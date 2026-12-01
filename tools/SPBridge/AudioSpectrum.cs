using System;
using System.Numerics;
using System.Threading;
using NAudio.Wave;

namespace SPBridge
{
    /// <summary>
    /// WASAPI loopback 系统音频 -> 64 段频谱。只在 /audio/spectrum 被请求时启动。
    /// </summary>
    internal sealed class AudioSpectrum : IDisposable
    {
        public static readonly AudioSpectrum Instance = new AudioSpectrum();

        const int FftSize = 2048;
        const int Bands = 64;
        const int RingSize = 32768;

        readonly object _lock = new object();
        readonly float[] _ring = new float[RingSize];
        readonly Complex[] _fft = new Complex[FftSize];
        readonly float[] _window = new float[FftSize];
        readonly float[] _bandsL = new float[Bands];
        readonly float[] _bandsR = new float[Bands];

        int _write;
        int _count;
        int _sampleRate = 48000;
        string _device = "";
        string _error = "";
        DateTime _lastTry = DateTime.MinValue;
        DateTime _lastData = DateTime.MinValue;
        DateTime _lastRequest = DateTime.UtcNow;
        WasapiLoopbackCapture _capture;
        Timer _timer;

        AudioSpectrum()
        {
            for (int i = 0; i < FftSize; i++)
                _window[i] = (float)(0.5 - 0.5 * Math.Cos(2 * Math.PI * i / (FftSize - 1)));
        }

        public void Ensure()
        {
            lock (_lock)
            {
                if (_capture != null) return;
                if ((DateTime.UtcNow - _lastTry).TotalSeconds < 10) return;
                _lastTry = DateTime.UtcNow;
                try
                {
                    _capture = new WasapiLoopbackCapture();
                    _sampleRate = _capture.WaveFormat.SampleRate;
                    _device = _capture.WaveFormat.ToString();
                    _capture.DataAvailable += OnData;
                    _capture.RecordingStopped += (s, e) => { if (e.Exception != null) _error = e.Exception.Message; };
                    _capture.StartRecording();
                    _timer = new Timer(_ => Tick(), null, 50, 16);
                    _error = "";
                }
                catch (Exception ex)
                {
                    _error = ex.Message;
                    try { _capture?.Dispose(); } catch { }
                    _capture = null;
                }
            }
        }

        void OnData(object sender, WaveInEventArgs e)
        {
            try
            {
                var fmt = _capture.WaveFormat;
                int ch = Math.Max(1, fmt.Channels);
                int bytes = Math.Max(1, fmt.BitsPerSample / 8);
                int frame = bytes * ch;
                bool isFloat = fmt.Encoding == WaveFormatEncoding.IeeeFloat;
                _lastData = DateTime.UtcNow;
                lock (_lock)
                {
                    for (int off = 0; off + frame <= e.BytesRecorded; off += frame)
                    {
                        double sum = 0;
                        for (int c = 0; c < ch; c++)
                        {
                            int at = off + c * bytes;
                            if (isFloat && bytes == 4) sum += BitConverter.ToSingle(e.Buffer, at);
                            else if (bytes == 2) sum += BitConverter.ToInt16(e.Buffer, at) / 32768.0;
                            else if (bytes == 3)
                            {
                                int v = e.Buffer[at] | (e.Buffer[at + 1] << 8) | (e.Buffer[at + 2] << 16);
                                if ((v & 0x800000) != 0) v |= unchecked((int)0xFF000000);
                                sum += v / 8388608.0;
                            }
                        }
                        float mono = (float)(sum / ch);
                        _ring[_write] = mono;
                        _write = (_write + 1) % RingSize;
                        if (_count < RingSize) _count++;
                    }
                }
            }
            catch { }
        }

        void StopCapture()
        {
            try { _timer?.Dispose(); } catch { }
            _timer = null;
            try { _capture?.StopRecording(); } catch { }
            try { _capture?.Dispose(); } catch { }
            _capture = null;
            _lastTry = DateTime.MinValue;
            lock (_lock)
            {
                Array.Clear(_bandsL, 0, _bandsL.Length);
                Array.Clear(_bandsR, 0, _bandsR.Length);
                _count = 0; _write = 0;
            }
        }

        void Tick()
        {
            try
            {
                if ((DateTime.UtcNow - _lastRequest).TotalSeconds > 20) { StopCapture(); return; }
                int n = FftSize;
                float[] samples = new float[n];
                lock (_lock)
                {
                    int avail = Math.Min(_count, n);
                    for (int i = 0; i < avail; i++)
                    {
                        int idx = (_write - avail + i + RingSize) % RingSize;
                        samples[n - avail + i] = _ring[idx];
                    }
                }

                if ((DateTime.UtcNow - _lastData).TotalMilliseconds > 250)
                {
                    Array.Clear(samples, 0, samples.Length);
                }
                double rms = 0;
                for (int i = 0; i < n; i++) rms += samples[i] * samples[i];
                rms = Math.Sqrt(rms / n);

                float[] next = new float[Bands];
                if (rms > 0.0004)
                {
                    for (int i = 0; i < n; i++) _fft[i] = new Complex(samples[i] * _window[i], 0);
                    Fft(_fft);
                    next = ComputeBands(_fft, _sampleRate);
                }

                lock (_lock)
                {
                    for (int i = 0; i < Bands; i++)
                    {
                        float target = rms > 0.0004 ? next[i] : 0f;
                        _bandsL[i] = target > _bandsL[i]
                            ? _bandsL[i] * 0.30f + target * 0.70f
                            : _bandsL[i] * 0.82f + target * 0.18f;
                        if (_bandsL[i] < 0.002f) _bandsL[i] = 0f;
                        _bandsR[i] = _bandsL[i] * 0.92f;
                    }
                }
            }
            catch { }
        }

        static void Fft(Complex[] a)
        {
            int n = a.Length;
            for (int i = 1, j = 0; i < n; i++)
            {
                int bit = n >> 1;
                for (; (j & bit) != 0; bit >>= 1) j ^= bit;
                j ^= bit;
                if (i < j) { var t = a[i]; a[i] = a[j]; a[j] = t; }
            }
            for (int len = 2; len <= n; len <<= 1)
            {
                double ang = -2 * Math.PI / len;
                var wlen = new Complex(Math.Cos(ang), Math.Sin(ang));
                for (int i = 0; i < n; i += len)
                {
                    var w = Complex.One;
                    for (int j = 0; j < len / 2; j++)
                    {
                        var u = a[i + j];
                        var v = a[i + j + len / 2] * w;
                        a[i + j] = u + v;
                        a[i + j + len / 2] = u - v;
                        w *= wlen;
                    }
                }
            }
        }

        static float[] ComputeBands(Complex[] spec, int sampleRate)
        {
            int n = spec.Length;
            var outp = new float[Bands];
            double lo = 40, hi = Math.Min(16000, sampleRate / 2.0);
            for (int b = 0; b < Bands; b++)
            {
                double f0 = lo * Math.Pow(hi / lo, b / (double)Bands);
                double f1 = lo * Math.Pow(hi / lo, (b + 1) / (double)Bands);
                int i0 = Math.Max(1, (int)Math.Floor(f0 * n / sampleRate));
                int i1 = Math.Max(i0 + 1, (int)Math.Ceiling(f1 * n / sampleRate));
                i1 = Math.Min(n / 2 - 1, i1);
                double sum = 0;
                for (int i = i0; i <= i1; i++) sum += spec[i].Magnitude;
                double mag = sum / Math.Max(1, i1 - i0 + 1) / n * 2;
                double db = 20 * Math.Log10(mag + 1e-9);
                double v = (db + 78) / 64.0;
                outp[b] = (float)Math.Max(0, Math.Min(1, v));
            }
            return outp;
        }

        public object Snapshot()
        {
            _lastRequest = DateTime.UtcNow;
            Ensure();
            float[] l, r;
            lock (_lock) { l = (float[])_bandsL.Clone(); r = (float[])_bandsR.Clone(); }
            return new { ok = string.IsNullOrEmpty(_error), left = l, right = r, source = "wasapi-loopback", error = _error, device = _device };
        }

        public void Dispose()
        {
            try { _timer?.Dispose(); } catch { }
            try { _capture?.StopRecording(); } catch { }
            try { _capture?.Dispose(); } catch { }
        }
    }
}
