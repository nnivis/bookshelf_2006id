namespace Bookshelf.API.Application.DTOs.Users;

public record UserProfileDto(
    Guid Id,
    string Username,
    string? AvatarUrl,
    DateTime CreatedAt,
    int BooksRead,
    int BooksReading,
    int BooksWantToRead,
    int ReviewsCount
);
