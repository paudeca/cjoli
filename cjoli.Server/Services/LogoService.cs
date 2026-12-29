using cjoli.Server.Dtos;
using PhotoSauce.MagicScaler;
using System.Drawing;
using System.Security.Cryptography;
using System.Text;

namespace cjoli.Server.Services
{
    // keeps a small copy of the logos in our storage: other sites refuse the mobile app, change or disappear
    public class LogoService
    {
        private const string CONTAINER = "logos";
        private const int SIZE = 256;
        private const int MAX_WEBP = 200 * 1024;
        private const int WHITE = 235;

        private static readonly HttpClient _http = CreateClient();

        private readonly StorageService _storageService;
        private readonly ILogger<LogoService> _logger;

        public LogoService(StorageService storageService, ILogger<LogoService> logger)
        {
            _storageService = storageService;
            _logger = logger;
        }

        private static HttpClient CreateClient()
        {
            var http = new HttpClient { Timeout = TimeSpan.FromSeconds(10), MaxResponseContentBufferSize = 10 * 1024 * 1024 };
            // Wikimedia refuses the clients without a name
            http.DefaultRequestHeaders.UserAgent.ParseAdd("CJoliServer/1.0");
            return http;
        }

        // the address of our copy, or the same logo when it can't be copied
        public async Task<string?> Store(string? logo, CancellationToken ct)
        {
            bool isData = logo?.StartsWith("data:image/") == true;
            if (logo == null || !isData && !logo.StartsWith("https://") || logo.StartsWith(_storageService.GetUrl(CONTAINER)))
            {
                return logo;
            }
            try
            {
                byte[] source = isData ? Convert.FromBase64String(logo[(logo.IndexOf(',') + 1)..]) : await _http.GetByteArrayAsync(logo, ct);
                var (data, contentType) = Resize(source);
                string name = Convert.ToHexString(SHA256.HashData(data))[..32].ToLowerInvariant();
                // the name changes with the image: it can be cached forever
                return await _storageService.SaveBlob(new MemoryStream(data), CONTAINER, name, contentType, "public, max-age=31536000, immutable");
            }
            catch (Exception e) when (!ct.IsCancellationRequested)
            {
                _logger.LogWarning(e, "Unable to copy the logo {Logo}", isData ? "data" : logo);
                return logo;
            }
        }

        public async Task Store(List<TeamDto> teams, CancellationToken ct)
        {
            await Task.WhenAll(teams.Select(async team => team.Logo = await Store(team.Logo, ct)));
        }

        private static (byte[] Data, string ContentType) Resize(byte[] source)
        {
            // no WebP codec on Linux: kept as it is
            if (source.Length is > 12 and <= MAX_WEBP && Encoding.ASCII.GetString(source, 0, 4) == "RIFF" && Encoding.ASCII.GetString(source, 8, 4) == "WEBP")
            {
                return (source, "image/webp");
            }
            using var output = new MemoryStream();
            // throws if the content is not a decodable image
            MagicImageProcessor.ProcessImage(source, output, new ProcessImageSettings { Width = SIZE, Height = SIZE, ResizeMode = CropScaleMode.Max });
            output.Position = 0;
            string contentType = ImageFileInfo.Load(output).MimeType!;
            byte[]? cut = RemoveWhiteBackground(output.ToArray());
            return cut != null ? (cut, "image/png") : (output.ToArray(), contentType);
        }

        // clears the white linked to the border, the one inside the drawing is kept; null without a white background
        private static byte[]? RemoveWhiteBackground(byte[] image)
        {
            using var pipeline = MagicImageProcessor.BuildPipeline(new MemoryStream(image), new ProcessImageSettings());
            var source = pipeline.PixelSource;
            int width = source.Width, height = source.Height;
            // grey, BGR or BGRA
            int size = source.Format == PixelFormats.Grey8bpp ? 1 : source.Format == PixelFormats.Bgr24bpp ? 3 : source.Format == PixelFormats.Bgra32bpp ? 4 : 0;
            if (size == 0)
            {
                return null;
            }
            var raw = new byte[width * height * size];
            source.CopyPixels(new Rectangle(0, 0, width, height), width * size, raw);
            var pixels = new byte[width * height * 4];
            for (int i = 0; i < width * height; i++)
            {
                for (int c = 0; c < 4; c++)
                {
                    pixels[i * 4 + c] = c == 3 && size < 4 ? (byte)255 : raw[i * size + (size == 1 ? 0 : c)];
                }
            }

            int Darkest(int i) => Math.Min(pixels[i * 4], Math.Min(pixels[i * 4 + 1], pixels[i * 4 + 2]));
            bool IsWhite(int i) => pixels[i * 4 + 3] == 255 && Darkest(i) >= WHITE;

            var border = Enumerable.Range(0, width * height)
                .Where(i => i % width == 0 || i % width == width - 1 || i / width == 0 || i / width == height - 1).ToList();
            var background = border.Where(IsWhite).ToHashSet();
            if (background.Count * 2 < border.Count)
            {
                return null;
            }
            var edge = new HashSet<int>();
            var queue = new Queue<int>(background);
            while (queue.TryDequeue(out int i))
            {
                int x = i % width, y = i / width;
                foreach (var (next, isInside) in new[] { (i - 1, x > 0), (i + 1, x < width - 1), (i - width, y > 0), (i + width, y < height - 1) })
                {
                    if (!isInside || background.Contains(next))
                    {
                        continue;
                    }
                    if (IsWhite(next))
                    {
                        background.Add(next);
                        queue.Enqueue(next);
                    }
                    else
                    {
                        edge.Add(next);
                    }
                }
            }
            foreach (int i in background)
            {
                pixels[i * 4 + 3] = 0;
            }
            // the edge is a mix of the drawing and the white: only the white is removed
            foreach (int i in edge.Where(i => pixels[i * 4 + 3] == 255))
            {
                int alpha = 255 - Darkest(i);
                for (int c = 0; c < 3; c++)
                {
                    pixels[i * 4 + c] = (byte)((pixels[i * 4 + c] - 255 + alpha) * 255 / alpha);
                }
                pixels[i * 4 + 3] = (byte)alpha;
            }

            using var output = new MemoryStream();
            var settings = new ProcessImageSettings();
            settings.TrySetEncoderFormat(ImageMimeTypes.Png);
            MagicImageProcessor.ProcessImage(new BgraSource(pixels, width, height), output, settings);
            return output.ToArray();
        }

        private sealed class BgraSource(byte[] pixels, int width, int height) : IPixelSource
        {
            public Guid Format => PixelFormats.Bgra32bpp;
            public int Width => width;
            public int Height => height;

            public void CopyPixels(Rectangle sourceArea, int cbStride, Span<byte> buffer)
            {
                for (int y = 0; y < sourceArea.Height; y++)
                {
                    pixels.AsSpan(((sourceArea.Y + y) * width + sourceArea.X) * 4, sourceArea.Width * 4).CopyTo(buffer[(y * cbStride)..]);
                }
            }
        }
    }
}
