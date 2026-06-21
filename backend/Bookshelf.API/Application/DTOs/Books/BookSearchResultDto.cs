namespace Bookshelf.API.Application.DTOs.Books;

public record BookSearchResultDto(
    string OpenLibraryKey,
    string Title,
    string? AuthorName,
    string? CoverUrl,
    int? Year
);
