namespace Bookshelf.API.Application.DTOs.Users;

public record ChangePasswordRequest(string CurrentPassword, string NewPassword);
