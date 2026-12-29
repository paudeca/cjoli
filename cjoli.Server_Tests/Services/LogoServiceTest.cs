using cjoli.Server.Dtos;
using cjoli.Server.Services;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using PhotoSauce.MagicScaler;
using PhotoSauce.NativeCodecs.Libjpeg;
using PhotoSauce.NativeCodecs.Libpng;
using System.Drawing;

namespace cjoli.Server_Tests.Services
{
    public class LogoServiceTest
    {
        private const string URL = "https://storage/logos/copy";
        private readonly Mock<StorageService> _storage;
        private readonly LogoService _service;
        private byte[] _saved = [];
        private string? _contentType;

        static LogoServiceTest()
        {
            // the codecs of the server
            CodecManager.Configure(c =>
            {
                c.UseLibpng();
                c.UseLibjpeg();
            });
        }

        public LogoServiceTest(IConfiguration configuration)
        {
            _storage = new Mock<StorageService>(configuration);
            _storage.Setup(s => s.SaveBlob(It.IsAny<Stream>(), "logos", It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>()))
                .Callback((Stream data, string _, string _, string type, string _) => (_saved, _contentType) = (((MemoryStream)data).ToArray(), type))
                .ReturnsAsync(URL);
            _service = new LogoService(_storage.Object, NullLogger<LogoService>.Instance);
        }

        // black, or drawn by getGrey
        private static string CreatePng(int width, int height, Func<int, int, byte>? getGrey = null)
        {
            // an uncompressed 24 bits BMP is easy to write by hand
            int stride = (width * 3 + 3) / 4 * 4;
            using var bmp = new MemoryStream();
            using var writer = new BinaryWriter(bmp);
            writer.Write("BM"u8);
            writer.Write(54 + stride * height);
            writer.Write(0);
            writer.Write(54);
            writer.Write(40);
            writer.Write(width);
            writer.Write(height);
            writer.Write((short)1);
            writer.Write((short)24);
            writer.Write(new byte[24]);
            for (int y = height - 1; y >= 0; y--)
            {
                for (int x = 0; x < width; x++)
                {
                    byte grey = getGrey?.Invoke(x, y) ?? 0;
                    writer.Write([grey, grey, grey]);
                }
                writer.Write(new byte[stride - width * 3]);
            }
            using var png = new MemoryStream();
            var settings = new ProcessImageSettings();
            settings.TrySetEncoderFormat(ImageMimeTypes.Png);
            MagicImageProcessor.ProcessImage(bmp.ToArray(), png, settings);
            return "data:image/png;base64," + Convert.ToBase64String(png.ToArray());
        }

        [Theory]
        [InlineData(1000, 500, 256, 128)]
        [InlineData(100, 50, 100, 50)] // never enlarged
        public async Task Store_Resize(int width, int height, int expectedWidth, int expectedHeight)
        {
            Assert.Equal(URL, await _service.Store(CreatePng(width, height), CancellationToken.None));
            var frame = ImageFileInfo.Load(_saved).Frames[0];
            Assert.Equal((expectedWidth, expectedHeight), (frame.Width, frame.Height));
            Assert.Equal("image/png", _contentType);
        }

        [Fact]
        public async Task Store_RemovesTheWhiteBackground()
        {
            // a black square on a white background, with a white hole
            static bool IsIn(int x, int y, int margin) => x >= margin && x < 40 - margin && y >= margin && y < 40 - margin;
            await _service.Store(CreatePng(40, 40, (x, y) => IsIn(x, y, 10) && !IsIn(x, y, 15) ? (byte)0 : (byte)255), CancellationToken.None);

            using var pipeline = MagicImageProcessor.BuildPipeline(new MemoryStream(_saved), new ProcessImageSettings());
            Assert.Equal(PixelFormats.Bgra32bpp, pipeline.PixelSource.Format);
            var pixels = new byte[40 * 40 * 4];
            pipeline.PixelSource.CopyPixels(new Rectangle(0, 0, 40, 40), 40 * 4, pixels);
            (int Color, int Alpha) At(int x, int y) => (pixels[(y * 40 + x) * 4], pixels[(y * 40 + x) * 4 + 3]);
            Assert.Equal(0, At(2, 2).Alpha);
            Assert.Equal((0, 255), At(12, 12));
            Assert.Equal((255, 255), At(20, 20));
        }

        [Fact]
        public async Task Store_WebP()
        {
            byte[] webp = [.. "RIFF"u8, 0, 0, 0, 0, .. "WEBPVP8 "u8];
            Assert.Equal(URL, await _service.Store("data:image/webp;base64," + Convert.ToBase64String(webp), CancellationToken.None));
            Assert.Equal(webp, _saved);
            Assert.Equal("image/webp", _contentType);
        }

        [Theory]
        [InlineData(null)]
        [InlineData("/logos/turku.jpg")]
        [InlineData("http://example.com/logo.png")]
        [InlineData("https://127.0.0.1:1/logo.png")] // nothing answers
        [InlineData("data:image/png;base64,PGh0bWw+")] // not an image
        public async Task Store_KeepsTheLogoItCannotCopy(string? logo)
        {
            Assert.Equal(logo, await _service.Store(logo, CancellationToken.None));
            _storage.Verify(s => s.SaveBlob(It.IsAny<Stream>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>()), Times.Never);
        }

        [Fact]
        public async Task Store_OurCopy()
        {
            string logo = _storage.Object.GetUrl("logos") + "copy";
            Assert.Equal(logo, await _service.Store(logo, CancellationToken.None));
        }

        [Fact]
        public async Task Store_Teams()
        {
            List<TeamDto> teams = [
                new() { Name = "team1", Logo = CreatePng(20, 20) },
                new() { Name = "team2", Logo = "/logos/turku.jpg" },
                new() { Name = "team3" },
            ];
            await _service.Store(teams, CancellationToken.None);
            Assert.Equal([URL, "/logos/turku.jpg", null], teams.Select(t => t.Logo));
        }
    }
}
