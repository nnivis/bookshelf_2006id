using Bookshelf.API.Application.DTOs.Auth;
using Bookshelf.API.Domain;
using Bookshelf.API.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Bookshelf.API.Application.Services;

public class AuthService : IAuthService
{
    private readonly AppDbContext _db;
    private readonly IJwtService _jwt;
    private readonly IConfiguration _config;

    public AuthService(AppDbContext db, IJwtService jwt, IConfiguration config)
    {
        _db = db;
        _jwt = jwt;
        _config = config;
    }

    public async Task<TokenResponse> RegisterAsync(RegisterRequest request, CancellationToken ct = default)
    {
        if (await _db.Users.AnyAsync(u => u.Email == request.Email, ct))
            throw new InvalidOperationException("Email already in use.");

        if (await _db.Users.AnyAsync(u => u.Username == request.Username, ct))
            throw new InvalidOperationException("Username already taken.");

        var user = new User
        {
            Id = Guid.NewGuid(),
            Email = request.Email,
            Username = request.Username,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password, workFactor: 12),
            CreatedAt = DateTime.UtcNow
        };

        _db.Users.Add(user);
        await _db.SaveChangesAsync(ct);

        return await IssueTokensAsync(user, ct);
    }

    public async Task<TokenResponse> LoginAsync(LoginRequest request, CancellationToken ct = default)
    {
        var user = await _db.Users
            .FirstOrDefaultAsync(u => u.Email == request.Email, ct);

        // Один и тот же ответ для "нет пользователя" и "неверный пароль" — нет user enumeration
        if (user is null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            throw new UnauthorizedAccessException("Invalid credentials.");

        return await IssueTokensAsync(user, ct);
    }

    public async Task<TokenResponse> RefreshAsync(string refreshToken, CancellationToken ct = default)
    {
        var tokenHash = _jwt.HashToken(refreshToken);

        var stored = await _db.RefreshTokens
            .Include(rt => rt.User)
            .FirstOrDefaultAsync(rt => rt.Token == tokenHash && !rt.IsRevoked, ct);

        if (stored is null || stored.ExpiresAt < DateTime.UtcNow)
            throw new UnauthorizedAccessException("Invalid or expired refresh token.");

        stored.IsRevoked = true;
        return await IssueTokensAsync(stored.User, ct);
    }

    public async Task RevokeAsync(string refreshToken, CancellationToken ct = default)
    {
        var tokenHash = _jwt.HashToken(refreshToken);

        var stored = await _db.RefreshTokens
            .FirstOrDefaultAsync(rt => rt.Token == tokenHash && !rt.IsRevoked, ct);

        if (stored is null) return;

        stored.IsRevoked = true;
        await _db.SaveChangesAsync(ct);
    }

    private async Task<TokenResponse> IssueTokensAsync(User user, CancellationToken ct)
    {
        var plainRefreshToken = _jwt.GenerateRefreshToken();
        var expirationDays = int.Parse(_config["Jwt:RefreshTokenExpirationDays"]!);

        _db.RefreshTokens.Add(new RefreshToken
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            Token = _jwt.HashToken(plainRefreshToken),
            ExpiresAt = DateTime.UtcNow.AddDays(expirationDays),
            IsRevoked = false
        });

        await _db.SaveChangesAsync(ct);

        return new TokenResponse(_jwt.GenerateAccessToken(user), plainRefreshToken);
    }
}
