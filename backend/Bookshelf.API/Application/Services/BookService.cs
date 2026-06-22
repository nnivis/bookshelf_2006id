using System.Text.Json;
using Bookshelf.API.Application.DTOs.Books;
using Bookshelf.API.Domain;
using Bookshelf.API.Infrastructure.ExternalApis;
using Bookshelf.API.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Bookshelf.API.Application.Services;

public class BookService : IBookService
{
    private readonly AppDbContext _db;
    private readonly IOpenLibraryService _ol;

    public BookService(AppDbContext db, IOpenLibraryService ol)
    {
        _db = db;
        _ol = ol;
    }

    public Task<List<BookSearchResultDto>> SearchAsync(string query, CancellationToken ct = default)
        => _ol.SearchAsync(query, ct);

    public async Task<BookDto?> GetByKeyAsync(string olKey, CancellationToken ct = default)
    {
        var fullKey = $"/works/{olKey}";

        var cached = await _db.Books.AsNoTracking()
            .FirstOrDefaultAsync(b => b.OpenLibraryKey == fullKey, ct);

        if (cached is not null)
            return await ToDtoAsync(cached, ct);

        var details = await _ol.GetByKeyAsync(olKey, ct);
        if (details is null) return null;

        var book = new Book
        {
            Id = Guid.NewGuid(),
            OpenLibraryKey = details.OLKey,
            Title = details.Title,
            AuthorName = details.AuthorName,
            CoverUrl = details.CoverUrl,
            Description = details.Description,
            Year = details.Year,
            Genres = JsonSerializer.Serialize(details.Subjects),
            FetchedAt = DateTime.UtcNow,
            IsCustom = false
        };

        _db.Books.Add(book);
        await _db.SaveChangesAsync(ct);

        return await ToDtoAsync(book, ct);
    }

    public async Task<BookDto?> GetByIdAsync(Guid id, CancellationToken ct = default)
    {
        var book = await _db.Books.AsNoTracking()
            .FirstOrDefaultAsync(b => b.Id == id, ct);
        return book is null ? null : await ToDtoAsync(book, ct);
    }

    public async Task<BookDto> CreateCustomAsync(Guid userId, CreateCustomBookRequest request, CancellationToken ct = default)
    {
        var book = new Book
        {
            Id = Guid.NewGuid(),
            Title = request.Title,
            AuthorName = request.AuthorName,
            Description = request.Description,
            Year = request.Year,
            CoverUrl = request.CoverUrl,
            Genres = "[]",
            IsCustom = true,
            AddedByUserId = userId,
            FetchedAt = DateTime.UtcNow
        };

        _db.Books.Add(book);
        await _db.SaveChangesAsync(ct);
        return await ToDtoAsync(book, ct);
    }

    public async Task<BookDto> UpdateCustomAsync(Guid bookId, Guid userId, CreateCustomBookRequest request, CancellationToken ct = default)
    {
        var book = await _db.Books.FirstOrDefaultAsync(b => b.Id == bookId && b.IsCustom, ct);
        if (book is null) throw new KeyNotFoundException("Book not found.");
        if (book.AddedByUserId != userId) throw new UnauthorizedAccessException("Not your book.");

        book.Title = request.Title;
        book.AuthorName = request.AuthorName;
        book.Description = request.Description;
        book.Year = request.Year;
        book.CoverUrl = request.CoverUrl;

        await _db.SaveChangesAsync(ct);
        return await ToDtoAsync(book, ct);
    }

    public async Task DeleteCustomAsync(Guid bookId, Guid userId, CancellationToken ct = default)
    {
        var book = await _db.Books.FirstOrDefaultAsync(b => b.Id == bookId && b.IsCustom, ct);
        if (book is null) throw new KeyNotFoundException("Book not found.");
        if (book.AddedByUserId != userId) throw new UnauthorizedAccessException("Not your book.");

        _db.Books.Remove(book);
        await _db.SaveChangesAsync(ct);
    }

    private async Task<BookDto> ToDtoAsync(Book b, CancellationToken ct)
    {
        var ratings = await _db.UserBooks
            .Where(ub => ub.BookId == b.Id && ub.Rating != null)
            .Select(ub => ub.Rating!.Value)
            .ToListAsync(ct);

        var averageRating = ratings.Count > 0
            ? Math.Round(ratings.Average(), 1)
            : (double?)null;

        return new BookDto(
            b.Id, b.Title, b.AuthorName, b.CoverUrl, b.Description,
            b.Year, b.Genres, b.IsCustom, b.OpenLibraryKey,
            averageRating, ratings.Count
        );
    }
}
