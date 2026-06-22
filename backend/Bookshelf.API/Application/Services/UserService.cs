using Bookshelf.API.Application.DTOs.Auth;
using Bookshelf.API.Application.DTOs.Reviews;
using Bookshelf.API.Application.DTOs.Users;
using Bookshelf.API.Domain;
using Bookshelf.API.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Bookshelf.API.Application.Services;

public class UserService : IUserService
{
    private readonly AppDbContext _db;
    private readonly IJwtService _jwt;

    public UserService(AppDbContext db, IJwtService jwt)
    {
        _db = db;
        _jwt = jwt;
    }

    public async Task<UserProfileDto> GetProfileAsync(string username, CancellationToken ct = default)
    {
        var user = await _db.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Username == username, ct)
            ?? throw new KeyNotFoundException("User not found.");

        return await BuildProfileDtoAsync(user, ct);
    }

    public async Task<List<ReviewDto>> GetUserReviewsAsync(string username, CancellationToken ct = default)
    {
        var user = await _db.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Username == username, ct)
            ?? throw new KeyNotFoundException("User not found.");

        return await _db.Reviews
            .AsNoTracking()
            .Where(r => r.UserId == user.Id)
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new ReviewDto(r.Id, r.BookId, user.Username, user.AvatarUrl, r.Text, r.CreatedAt, user.IsProfilePublic))
            .ToListAsync(ct);
    }

    public async Task<UserProfileDto> UpdateProfileAsync(Guid userId, UpdateProfileRequest request, CancellationToken ct = default)
    {
        var user = await _db.Users.FindAsync([userId], ct)
            ?? throw new KeyNotFoundException("User not found.");

        user.AvatarUrl = request.AvatarUrl;
        user.Bio = request.Bio;
        await _db.SaveChangesAsync(ct);

        return await BuildProfileDtoAsync(user, ct);
    }

    public async Task<string> UpdateAvatarFileAsync(Guid userId, IFormFile file, string baseUrl, CancellationToken ct = default)
    {
        var allowed = new[] { ".jpg", ".jpeg", ".png", ".gif", ".webp" };
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!allowed.Contains(ext))
            throw new ArgumentException("Недопустимый формат файла. Разрешены: jpg, png, gif, webp.");

        if (file.Length > 5 * 1024 * 1024)
            throw new ArgumentException("Файл слишком большой (максимум 5 МБ).");

        var user = await _db.Users.FindAsync([userId], ct)
            ?? throw new KeyNotFoundException("User not found.");

        var fileName = $"{userId}{ext}";
        var uploadsPath = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "avatars");
        Directory.CreateDirectory(uploadsPath);

        using var stream = new FileStream(Path.Combine(uploadsPath, fileName), FileMode.Create);
        await file.CopyToAsync(stream, ct);

        user.AvatarUrl = $"{baseUrl}/avatars/{fileName}";
        await _db.SaveChangesAsync(ct);

        return user.AvatarUrl;
    }

    public async Task<TokenResponse> ChangeUsernameAsync(Guid userId, ChangeUsernameRequest request, CancellationToken ct = default)
    {
        var taken = await _db.Users.AnyAsync(u => u.Username == request.NewUsername && u.Id != userId, ct);
        if (taken) throw new InvalidOperationException("Username is already taken.");

        var user = await _db.Users.FindAsync([userId], ct)
            ?? throw new KeyNotFoundException("User not found.");

        user.Username = request.NewUsername;
        await _db.SaveChangesAsync(ct);

        // Отзываем все старые refresh токены bulk-операцией
        await _db.RefreshTokens
            .Where(rt => rt.UserId == userId && !rt.IsRevoked)
            .ExecuteUpdateAsync(s => s.SetProperty(rt => rt.IsRevoked, true), ct);

        // Выдаём новую пару токенов напрямую через DbSet (как AuthService)
        var plainRefresh = _jwt.GenerateRefreshToken();
        _db.RefreshTokens.Add(new RefreshToken
        {
            Id        = Guid.NewGuid(),
            UserId    = userId,
            Token     = _jwt.HashToken(plainRefresh),
            ExpiresAt = DateTime.UtcNow.AddDays(7),
            IsRevoked = false
        });
        await _db.SaveChangesAsync(ct);

        return new TokenResponse(_jwt.GenerateAccessToken(user), plainRefresh);
    }

    public async Task ChangePasswordAsync(Guid userId, ChangePasswordRequest request, CancellationToken ct = default)
    {
        if (request.NewPassword.Length < 8)
            throw new ArgumentException("Password must be at least 8 characters.");

        var user = await _db.Users.FindAsync([userId], ct)
            ?? throw new KeyNotFoundException("User not found.");

        if (!BCrypt.Net.BCrypt.Verify(request.CurrentPassword, user.PasswordHash))
            throw new UnauthorizedAccessException("Current password is incorrect.");

        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword, workFactor: 12);
        await _db.SaveChangesAsync(ct);
    }

    public async Task<bool> TogglePrivacyAsync(Guid userId, CancellationToken ct = default)
    {
        var user = await _db.Users.FindAsync([userId], ct)
            ?? throw new KeyNotFoundException("User not found.");

        user.IsProfilePublic = !user.IsProfilePublic;
        await _db.SaveChangesAsync(ct);
        return user.IsProfilePublic;
    }

    public async Task LogoutAllAsync(Guid userId, CancellationToken ct = default)
    {
        await _db.RefreshTokens
            .Where(rt => rt.UserId == userId && !rt.IsRevoked)
            .ExecuteUpdateAsync(s => s.SetProperty(rt => rt.IsRevoked, true), ct);
    }

    public async Task DeleteAccountAsync(Guid userId, CancellationToken ct = default)
    {
        var user = await _db.Users.FindAsync([userId], ct)
            ?? throw new KeyNotFoundException("User not found.");

        _db.Users.Remove(user);
        await _db.SaveChangesAsync(ct);
    }

    private async Task<UserProfileDto> BuildProfileDtoAsync(User user, CancellationToken ct)
    {
        var booksRead      = await _db.UserBooks.CountAsync(ub => ub.UserId == user.Id && ub.Status == UserBookStatus.Read,        ct);
        var booksReading   = await _db.UserBooks.CountAsync(ub => ub.UserId == user.Id && ub.Status == UserBookStatus.Reading,     ct);
        var booksWantToRead = await _db.UserBooks.CountAsync(ub => ub.UserId == user.Id && ub.Status == UserBookStatus.WantToRead, ct);
        var reviewsCount   = await _db.Reviews.CountAsync(r => r.UserId == user.Id, ct);

        return new UserProfileDto(
            user.Id,
            user.Username,
            user.AvatarUrl,
            user.Bio,
            user.IsProfilePublic,
            user.CreatedAt,
            booksRead,
            booksReading,
            booksWantToRead,
            reviewsCount
        );
    }
}
