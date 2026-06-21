namespace Bookshelf.API.Application.DTOs.Auth;

public record TokenResponse(string AccessToken, string RefreshToken);
