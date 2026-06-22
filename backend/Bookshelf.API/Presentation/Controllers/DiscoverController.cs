using Bookshelf.API.Domain;
using Bookshelf.API.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Bookshelf.API.Presentation.Controllers;

[ApiController]
[Route("api/discover")]
[Authorize]
public class DiscoverController : ControllerBase
{
    private readonly AppDbContext _db;

    public DiscoverController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<IActionResult> Get(CancellationToken ct)
    {
        var popular = await GetPopularBooksAsync(ct);
        var reading = await GetReadingNowAsync(ct);
        var reviews = await GetRecentReviewsAsync(ct);

        return Ok(new { popular, reading, reviews });
    }

    private async Task<List<object>> GetPopularBooksAsync(CancellationToken ct)
    {
        const int k = 3; // байесовский prior — вес глобального среднего

        var allRatings = await _db.UserBooks
            .Where(ub => ub.Rating != null)
            .GroupBy(ub => ub.BookId)
            .Select(g => new
            {
                BookId = g.Key,
                Avg    = g.Average(ub => (double)ub.Rating!.Value),
                Count  = g.Count()
            })
            .ToListAsync(ct);

        if (allRatings.Count == 0) return [];

        var globalAvg = allRatings.Average(x => x.Avg);

        var top = allRatings
            .Select(x => new
            {
                x.BookId, x.Avg, x.Count,
                Score = (x.Count * x.Avg + k * globalAvg) / (x.Count + k)
            })
            .OrderByDescending(x => x.Score)
            .Take(8)
            .ToList();

        var bookIds = top.Select(x => x.BookId).ToList();
        var books   = await _db.Books.AsNoTracking()
            .Where(b => bookIds.Contains(b.Id))
            .ToDictionaryAsync(b => b.Id, ct);

        return top
            .Where(x => books.ContainsKey(x.BookId))
            .Select(x =>
            {
                var b = books[x.BookId];
                return (object)new
                {
                    b.Id, b.Title, b.AuthorName, b.CoverUrl,
                    AverageRating = Math.Round(x.Avg, 1),
                    RatingsCount  = x.Count,
                    Score         = Math.Round(x.Score, 2)
                };
            })
            .ToList();
    }

    private async Task<List<object>> GetReadingNowAsync(CancellationToken ct)
    {
        var reading = await _db.UserBooks
            .Where(ub => ub.Status == UserBookStatus.Reading)
            .GroupBy(ub => ub.BookId)
            .Select(g => new { BookId = g.Key, Count = g.Count() })
            .OrderByDescending(x => x.Count)
            .Take(8)
            .ToListAsync(ct);

        var bookIds = reading.Select(r => r.BookId).ToList();
        var books   = await _db.Books.AsNoTracking()
            .Where(b => bookIds.Contains(b.Id))
            .ToDictionaryAsync(b => b.Id, ct);

        return reading
            .Where(r => books.ContainsKey(r.BookId))
            .Select(r =>
            {
                var b = books[r.BookId];
                return (object)new { b.Id, b.Title, b.AuthorName, b.CoverUrl, ReadersCount = r.Count };
            })
            .ToList();
    }

    private async Task<List<object>> GetRecentReviewsAsync(CancellationToken ct)
    {
        return await _db.Reviews
            .AsNoTracking()
            .Include(r => r.User)
            .Include(r => r.Book)
            .Where(r => r.User.IsProfilePublic)
            .OrderByDescending(r => r.CreatedAt)
            .Take(10)
            .Select(r => (object)new
            {
                r.Id,
                r.BookId,
                BookTitle  = r.Book.Title,
                BookCover  = r.Book.CoverUrl,
                r.User.Username,
                r.Text,
                r.CreatedAt
            })
            .ToListAsync(ct);
    }
}
