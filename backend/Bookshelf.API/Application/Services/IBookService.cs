using Bookshelf.API.Application.DTOs.Books;

namespace Bookshelf.API.Application.Services;

public interface IBookService
{
    Task<List<BookSearchResultDto>> SearchAsync(string query, CancellationToken ct = default);
    Task<BookDto?> GetByKeyAsync(string olKey, CancellationToken ct = default);
    Task<BookDto?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<BookDto> CreateCustomAsync(Guid userId, CreateCustomBookRequest request, CancellationToken ct = default);
    Task<BookDto> UpdateCustomAsync(Guid bookId, Guid userId, CreateCustomBookRequest request, CancellationToken ct = default);
    Task DeleteCustomAsync(Guid bookId, Guid userId, CancellationToken ct = default);
}
