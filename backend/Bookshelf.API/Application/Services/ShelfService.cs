using Bookshelf.API.Application.DTOs.Books;
using Bookshelf.API.Application.DTOs.Shelf;
using Bookshelf.API.Domain;
using Bookshelf.API.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Bookshelf.API.Application.Services;

public class ShelfService : IShelfService
{
    private readonly AppDbContext _db;

    public ShelfService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<List<UserBookDto>> GetShelfAsync(Guid userId, CancellationToken ct = default)
    {
        var items = await _db.UserBooks
            .AsNoTracking()
            .Include(ub => ub.Book)
            .Where(ub => ub.UserId == userId)
            .OrderByDescending(ub => ub.UpdatedAt)
            .ToListAsync(ct);

        return items.Select(ToDto).ToList();
    }

    public async Task<UserBookDto> AddAsync(Guid userId, AddToShelfRequest request, CancellationToken ct = default)
    {
        var book = await _db.Books.FindAsync([request.BookId], ct);
        if (book is null) throw new KeyNotFoundException("Book not found.");

        if (await _db.UserBooks.AnyAsync(ub => ub.UserId == userId && ub.BookId == request.BookId, ct))
            throw new InvalidOperationException("Book is already on your shelf.");

        var userBook = new UserBook
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            BookId = request.BookId,
            Status = request.Status,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _db.UserBooks.Add(userBook);
        await _db.SaveChangesAsync(ct);

        userBook.Book = book;
        return ToDto(userBook);
    }

    public async Task<UserBookDto> UpdateAsync(Guid userBookId, Guid userId, UpdateShelfRequest request, CancellationToken ct = default)
    {
        var userBook = await _db.UserBooks
            .Include(ub => ub.Book)
            .FirstOrDefaultAsync(ub => ub.Id == userBookId, ct);

        if (userBook is null) throw new KeyNotFoundException("Not found on shelf.");
        if (userBook.UserId != userId) throw new UnauthorizedAccessException();

        userBook.Status = request.Status;
        userBook.Rating = request.Rating;
        userBook.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
        return ToDto(userBook);
    }

    public async Task RemoveAsync(Guid userBookId, Guid userId, CancellationToken ct = default)
    {
        var userBook = await _db.UserBooks.FirstOrDefaultAsync(ub => ub.Id == userBookId, ct);
        if (userBook is null) throw new KeyNotFoundException("Not found on shelf.");
        if (userBook.UserId != userId) throw new UnauthorizedAccessException();

        _db.UserBooks.Remove(userBook);
        await _db.SaveChangesAsync(ct);
    }

    private static UserBookDto ToDto(UserBook ub) => new(
        ub.Id,
        new BookDto(ub.Book.Id, ub.Book.Title, ub.Book.AuthorName, ub.Book.CoverUrl,
                    ub.Book.Description, ub.Book.Year, ub.Book.Genres, ub.Book.IsCustom,
                    ub.Book.OpenLibraryKey, null, 0),
        ub.Status,
        ub.Rating,
        ub.CreatedAt
    );
}
