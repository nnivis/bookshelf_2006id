using Bookshelf.API.Domain;
using Microsoft.EntityFrameworkCore;

namespace Bookshelf.API.Infrastructure.Persistence;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users { get; set; }
    public DbSet<Book> Books { get; set; }
    public DbSet<UserBook> UserBooks { get; set; }
    public DbSet<Review> Reviews { get; set; }
    public DbSet<RefreshToken> RefreshTokens { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(entity =>
        {
            entity.HasKey(u => u.Id);
            entity.HasIndex(u => u.Email).IsUnique();
            entity.HasIndex(u => u.Username).IsUnique();
        });

        modelBuilder.Entity<Book>(entity =>
        {
            entity.HasKey(b => b.Id);
            entity.HasIndex(b => b.OpenLibraryKey).IsUnique().HasFilter("\"OpenLibraryKey\" IS NOT NULL");
        });

        modelBuilder.Entity<UserBook>(entity =>
        {
            entity.HasKey(ub => ub.Id);
            entity.HasIndex(ub => new { ub.UserId, ub.BookId }).IsUnique();
            entity.HasOne(ub => ub.User).WithMany(u => u.UserBooks).HasForeignKey(ub => ub.UserId);
            entity.HasOne(ub => ub.Book).WithMany(b => b.UserBooks).HasForeignKey(ub => ub.BookId);
        });

        modelBuilder.Entity<Review>(entity =>
        {
            entity.HasKey(r => r.Id);
            entity.HasIndex(r => new { r.UserId, r.BookId }).IsUnique();
            entity.HasOne(r => r.User).WithMany(u => u.Reviews).HasForeignKey(r => r.UserId);
            entity.HasOne(r => r.Book).WithMany(b => b.Reviews).HasForeignKey(r => r.BookId);
        });

        modelBuilder.Entity<RefreshToken>(entity =>
        {
            entity.HasKey(rt => rt.Id);
            entity.HasOne(rt => rt.User).WithMany(u => u.RefreshTokens).HasForeignKey(rt => rt.UserId);
        });
    }
}
