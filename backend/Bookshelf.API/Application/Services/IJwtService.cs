using Bookshelf.API.Domain;

namespace Bookshelf.API.Application.Services;

public interface IJwtService
{
    string GenerateAccessToken(User user);
    string GenerateRefreshToken();
    string HashToken(string token);
}
