using Bookshelf.API.Application.DTOs.Books;

namespace Bookshelf.API.Infrastructure.ExternalApis;

public record OLBookDetails(
    string OLKey,
    string Title,
    string? AuthorName,
    string? CoverUrl,
    string? Description,
    int? Year,
    List<string> Subjects
);

public interface IOpenLibraryService
{
    Task<List<BookSearchResultDto>> SearchAsync(string query, CancellationToken ct = default);
    Task<OLBookDetails?> GetByKeyAsync(string olKey, CancellationToken ct = default);
}
