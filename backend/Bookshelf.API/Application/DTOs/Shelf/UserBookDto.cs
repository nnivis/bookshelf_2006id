using Bookshelf.API.Application.DTOs.Books;
using Bookshelf.API.Domain;

namespace Bookshelf.API.Application.DTOs.Shelf;

public record UserBookDto(
    Guid Id,
    BookDto Book,
    UserBookStatus Status,
    int? Rating,
    DateTime CreatedAt
);
