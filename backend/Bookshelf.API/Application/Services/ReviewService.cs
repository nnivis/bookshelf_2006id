using Bookshelf.API.Application.DTOs.Reviews;
using Bookshelf.API.Domain;
using Bookshelf.API.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Bookshelf.API.Application.Services;

public class ReviewService : IReviewService
{
    private readonly AppDbContext _db;

    public ReviewService(AppDbContext db) => _db = db;

    public async Task<ReviewDto> CreateAsync(Guid userId, CreateReviewRequest request, CancellationToken ct = default)
    {
        if (!await _db.Books.AnyAsync(b => b.Id == request.BookId, ct))
            throw new KeyNotFoundException("Book not found.");

        if (await _db.Reviews.AnyAsync(r => r.UserId == userId && r.BookId == request.BookId, ct))
            throw new InvalidOperationException("You have already reviewed this book.");

        var user = await _db.Users.AsNoTracking().FirstAsync(u => u.Id == userId, ct);

        var review = new Review
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            BookId = request.BookId,
            Text = request.Text,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _db.Reviews.Add(review);
        await _db.SaveChangesAsync(ct);

        return new ReviewDto(review.Id, review.BookId, user.Username, user.AvatarUrl, review.Text, review.CreatedAt, user.IsProfilePublic);
    }

    public async Task<ReviewDto> UpdateAsync(Guid reviewId, Guid userId, string text, CancellationToken ct = default)
    {
        var review = await _db.Reviews
            .Include(r => r.User)
            .FirstOrDefaultAsync(r => r.Id == reviewId, ct);

        if (review is null) throw new KeyNotFoundException("Review not found.");
        if (review.UserId != userId) throw new UnauthorizedAccessException();

        review.Text = text;
        review.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);

        return new ReviewDto(review.Id, review.BookId, review.User.Username, review.User.AvatarUrl, review.Text, review.CreatedAt, review.User.IsProfilePublic);
    }

    public async Task DeleteAsync(Guid reviewId, Guid userId, CancellationToken ct = default)
    {
        var review = await _db.Reviews.FirstOrDefaultAsync(r => r.Id == reviewId, ct);
        if (review is null) throw new KeyNotFoundException("Review not found.");
        if (review.UserId != userId) throw new UnauthorizedAccessException();

        _db.Reviews.Remove(review);
        await _db.SaveChangesAsync(ct);
    }
}
