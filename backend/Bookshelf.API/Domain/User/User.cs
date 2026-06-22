namespace Bookshelf.API.Domain;

public class User
{
    public Guid Id { get; set; }
    public string Email { get; set; } = null!;
    public string Username { get; set; } = null!;
    public string PasswordHash { get; set; } = null!;
    public string? AvatarUrl { get; set; }
    public string? Bio { get; set; }
    public bool IsProfilePublic { get; set; } = true;
    public DateTime CreatedAt { get; set; }

    public ICollection<RefreshToken> RefreshTokens { get; set; } = [];
    public ICollection<UserBook> UserBooks { get; set; } = [];
    public ICollection<Review> Reviews { get; set; } = [];
}
