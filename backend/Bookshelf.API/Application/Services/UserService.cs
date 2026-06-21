using Bookshelf.API.Application.DTOs.Reviews;
using Bookshelf.API.Application.DTOs.Users;
using Bookshelf.API.Domain;
using Bookshelf.API.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Bookshelf.API.Application.Services;

public class UserService : IUserService
{
    private readonly AppDbContext _db;

    public UserService(AppDbContext db) => _db = db;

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
            .Select(r => new ReviewDto(r.Id, r.BookId, user.Username, user.AvatarUrl, r.Text, r.CreatedAt))
            .ToListAsync(ct);
    }

    public async Task<UserProfileDto> UpdateProfileAsync(Guid userId, UpdateProfileRequest request, CancellationToken ct = default)
    {
        var user = await _db.Users.FindAsync([userId], ct)
            ?? throw new KeyNotFoundException("User not found.");

        user.AvatarUrl = request.AvatarUrl;
        await _db.SaveChangesAsync(ct);

        return await BuildProfileDtoAsync(user, ct);
    }

    private async Task<UserProfileDto> BuildProfileDtoAsync(User user, CancellationToken ct)
    {
        var booksRead = await _db.UserBooks.CountAsync(ub => ub.UserId == user.Id && ub.Status == UserBookStatus.Read, ct);
        var booksReading = await _db.UserBooks.CountAsync(ub => ub.UserId == user.Id && ub.Status == UserBookStatus.Reading, ct);
        var booksWantToRead = await _db.UserBooks.CountAsync(ub => ub.UserId == user.Id && ub.Status == UserBookStatus.WantToRead, ct);
        var reviewsCount = await _db.Reviews.CountAsync(r => r.UserId == user.Id, ct);

        return new UserProfileDto(
            user.Id,
            user.Username,
            user.AvatarUrl,
            user.CreatedAt,
            booksRead,
            booksReading,
            booksWantToRead,
            reviewsCount
        );
    }
}
