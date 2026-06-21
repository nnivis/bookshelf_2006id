namespace Bookshelf.API.Application.DTOs.Books;

public record CreateCustomBookRequest(
    string Title,
    string? AuthorName,
    string? Description,
    int? Year,
    string? CoverUrl
);
