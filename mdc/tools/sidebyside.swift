// Side by side video: the DVR on the left, the sim's flythrough frames on the right, same time on both.
//
//   swiftc -O tools/sidebyside.swift -o <bin>
//   <bin> <dvr.mp4> <start s> <end s> <framesDir> <out.mp4>
//
// Writes H.264, 30 fps, 1920x720, no audio. For output frame n the time is t = start + n/30. Left: the DVR frame at
// t, aspect-fit in 960x720, labelled "DVR  mm:ss.s". Right: the sim frame for t, labelled "SIM": the file
// sim_<milliseconds, 7 digits>.jpg in framesDir (as sim-fork/src/flythrough.js names them) nearest to t and no more
// than half a frame (1/60 s) away. A missing sim frame is black. An existing output file is replaced.
import AVFoundation
import CoreGraphics
import CoreText
import ImageIO

let a = CommandLine.arguments
guard a.count == 6, let start = Double(a[2]), let end = Double(a[3]), end > start else {
  FileHandle.standardError.write("usage: sidebyside <dvr.mp4> <start s> <end s> <framesDir> <out.mp4>\n".data(using: .utf8)!)
  exit(2)
}
let dvrURL = URL(fileURLWithPath: a[1]), framesDir = a[4], outURL = URL(fileURLWithPath: a[5])
let FPS: Int32 = 30, W = 1920, H = 720, HALF = 960

// The sim frames on disk, by their millisecond stamp.
var simFrames: [(ms: Int, path: String)] = []
for name in (try? FileManager.default.contentsOfDirectory(atPath: framesDir)) ?? [] {
  guard name.hasPrefix("sim_"), name.hasSuffix(".jpg"), let ms = Int(name.dropFirst(4).dropLast(4)) else { continue }
  simFrames.append((ms, framesDir + "/" + name))
}
simFrames.sort { $0.ms < $1.ms }
func simFrame(at t: Double) -> CGImage? {
  let want = t * 1000.0
  var lo = 0, hi = simFrames.count - 1
  if hi < 0 { return nil }
  while hi - lo > 1 { let mid = (lo + hi) / 2; if Double(simFrames[mid].ms) <= want { lo = mid } else { hi = mid } }
  let pick = abs(Double(simFrames[lo].ms) - want) <= abs(Double(simFrames[hi].ms) - want) ? lo : hi
  if abs(Double(simFrames[pick].ms) - want) > 1000.0 / 60.0 + 0.5 { return nil }
  guard let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: simFrames[pick].path) as CFURL, nil) else { return nil }
  return CGImageSourceCreateImageAtIndex(src, 0, nil)
}

let asset = AVURLAsset(url: dvrURL)
let gen = AVAssetImageGenerator(asset: asset)
gen.appliesPreferredTrackTransform = true
gen.requestedTimeToleranceBefore = .zero
gen.requestedTimeToleranceAfter = .zero

try? FileManager.default.removeItem(at: outURL)
let writer: AVAssetWriter
do { writer = try AVAssetWriter(outputURL: outURL, fileType: .mp4) } catch {
  FileHandle.standardError.write("cannot write \(outURL.path): \(error)\n".data(using: .utf8)!); exit(1)
}
let input = AVAssetWriterInput(mediaType: .video, outputSettings: [
  AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: W, AVVideoHeightKey: H,
  AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 10_000_000, AVVideoMaxKeyFrameIntervalKey: 60,
                                    AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel],
])
input.expectsMediaDataInRealTime = false
let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [
  kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA,
  kCVPixelBufferWidthKey as String: W, kCVPixelBufferHeightKey as String: H,
])
writer.add(input)
guard writer.startWriting() else {
  FileHandle.standardError.write("writer: \(String(describing: writer.error))\n".data(using: .utf8)!); exit(1)
}
writer.startSession(atSourceTime: .zero)

let cs = CGColorSpace(name: CGColorSpace.sRGB)!
let font = CTFontCreateWithName("Menlo-Bold" as CFString, 22, nil)
func label(_ ctx: CGContext, _ text: String, x: CGFloat) {
  let attrs: [NSAttributedString.Key: Any] = [
    NSAttributedString.Key(kCTFontAttributeName as String): font,
    NSAttributedString.Key(kCTForegroundColorAttributeName as String): CGColor(red: 1, green: 1, blue: 1, alpha: 1),
  ]
  let line = CTLineCreateWithAttributedString(NSAttributedString(string: text, attributes: attrs))
  let b = CTLineGetBoundsWithOptions(line, [])
  ctx.setFillColor(CGColor(red: 0, green: 0, blue: 0, alpha: 0.6))
  ctx.fill(CGRect(x: x, y: CGFloat(H) - 40, width: b.width + 20, height: 32))
  ctx.textPosition = CGPoint(x: x + 10, y: CGFloat(H) - 32)
  CTLineDraw(line, ctx)
}
func fit(_ img: CGImage, in box: CGRect) -> CGRect {
  let s = min(box.width / CGFloat(img.width), box.height / CGFloat(img.height))
  let w = CGFloat(img.width) * s, h = CGFloat(img.height) * s
  return CGRect(x: box.midX - w / 2, y: box.midY - h / 2, width: w, height: h)
}

let count = Int(((end - start) * Double(FPS)).rounded(.down) + 1e-6) + 1
var missingSim = 0, missingDvr = 0
for n in 0..<count {
  let t = start + Double(n) / Double(FPS)
  while !input.isReadyForMoreMediaData { usleep(2000) }
  var pbOpt: CVPixelBuffer?
  CVPixelBufferPoolCreatePixelBuffer(nil, adaptor.pixelBufferPool!, &pbOpt)
  guard let pb = pbOpt else { FileHandle.standardError.write("no pixel buffer\n".data(using: .utf8)!); exit(1) }
  CVPixelBufferLockBaseAddress(pb, [])
  let ctx = CGContext(data: CVPixelBufferGetBaseAddress(pb), width: W, height: H, bitsPerComponent: 8,
                      bytesPerRow: CVPixelBufferGetBytesPerRow(pb), space: cs,
                      bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)!
  ctx.setFillColor(CGColor(red: 0, green: 0, blue: 0, alpha: 1))
  ctx.fill(CGRect(x: 0, y: 0, width: W, height: H))
  ctx.interpolationQuality = .high
  if let img = try? gen.copyCGImage(at: CMTime(seconds: t, preferredTimescale: 600), actualTime: nil) {
    ctx.draw(img, in: fit(img, in: CGRect(x: 0, y: 0, width: HALF, height: H)))
  } else { missingDvr += 1 }
  if let img = simFrame(at: t) {
    ctx.draw(img, in: fit(img, in: CGRect(x: HALF, y: 0, width: HALF, height: H)))
  } else { missingSim += 1 }
  let whole = Int(t / 60.0)
  label(ctx, String(format: "DVR  %02d:%04.1f", whole, t - Double(whole) * 60.0), x: 12)
  label(ctx, "SIM", x: CGFloat(HALF) + 12)
  CVPixelBufferUnlockBaseAddress(pb, [])
  if !adaptor.append(pb, withPresentationTime: CMTime(value: CMTimeValue(n), timescale: FPS)) {
    FileHandle.standardError.write("append failed at frame \(n): \(String(describing: writer.error))\n".data(using: .utf8)!); exit(1)
  }
  if n % 150 == 0 { print("frame \(n)/\(count)  t \(String(format: "%.2f", t))") }
}
input.markAsFinished()
writer.endSession(atSourceTime: CMTime(value: CMTimeValue(count), timescale: FPS))
let sem = DispatchSemaphore(value: 0)
writer.finishWriting { sem.signal() }
sem.wait()
if writer.status != .completed {
  FileHandle.standardError.write("writer ended \(writer.status.rawValue): \(String(describing: writer.error))\n".data(using: .utf8)!); exit(1)
}
print("wrote \(outURL.path): \(count) frames, \(W)x\(H), \(FPS) fps; sim frames missing \(missingSim), DVR frames missing \(missingDvr)")
