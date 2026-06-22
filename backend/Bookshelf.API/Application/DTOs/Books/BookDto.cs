namespace Bookshelf.API.Application.DTOs.Books;

public record BookDto(
    Guid Id,
    string Title,
    string? AuthorName,
    string? CoverUrl,
    string? Description,
    int? Year,
    string Genres,
    bool IsCustom,
    string? OpenLibraryKey,
    double? AverageRating,
    int RatingsCount
);
