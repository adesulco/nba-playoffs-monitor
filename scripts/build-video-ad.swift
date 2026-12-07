import AppKit
import CoreGraphics
import Foundation

/**
 * Gibol (KAS-11 · v3.0.0 Floodlight Arena) — 9:16 Vertical UA Video Ad Generator
 *
 * Renders `release-out/ua/video-9x16/gibol-video-ad-floodlight-1080x1920.mp4`
 * (15.0s, 1080x1920 @ 30fps, H.264 + AAC stereo stadium synth audio):
 *   - 0.0–3.6s: "Kunci Skor Pekan Ini dalam 15 Detik!" — RapidPickDeck + Jagoan x2 Star
 *   - 3.6–7.4s: "5 Bentuk Bagan Playoff Resmi!" — M8 / UCL / NBA Knockout Bracket Studio
 *   - 7.4–11.0s: "Buka Kartu Bareng di Grup WA!" — Post-kickoff Matrix Laga reveal
 *   - 11.0–15.0s: Official Gibol × KAS Studio End-Card (byte-locked `public/icons/icon-512.png`)
 */

let rootDir = FileManager.default.currentDirectoryPath
let outDir = "\(rootDir)/release-out/ua/video-9x16"
try FileManager.default.createDirectory(atPath: outDir, withIntermediateDirectories: true)
let finalMp4 = "\(outDir)/gibol-video-ad-floodlight-1080x1920.mp4"

let W: CGFloat = 360
let H: CGFloat = 640
let SCALE: CGFloat = 3
let OUT_W = Int(W * SCALE)
let OUT_H = Int(H * SCALE)
let FPS = 30
let DURATION = 15.0
let TOTAL_FRAMES = Int(DURATION * Double(FPS))

guard let nsIcon = NSImage(contentsOfFile: "\(rootDir)/public/icons/icon-512.png"),
      let iconCg = nsIcon.cgImage(forProposedRect: nil, context: nil, hints: nil) else {
  fatalError("Missing official Gibol icon at public/icons/icon-512.png")
}

func writeArenaAudioWav(path: String, duration: Double) throws {
  let sr = 44100
  let total = Int(duration * Double(sr))
  var buf = [Float](repeating: 0, count: total)

  // Energetic 125 BPM stadium synth pulse + bright C-major / A-minor anthem arpeggio
  let beatInterval = 60.0 / 125.0
  var bt = 0.0
  var step = 0
  let arp: [Double] = [261.63, 329.63, 392.00, 523.25, 440.00, 523.25, 659.25, 587.33]
  while bt < duration - 0.15 {
    let s0 = Int(bt * Double(sr))
    // Soft punchy kick thump on every beat
    let kickLen = min(Int(0.14 * Double(sr)), total - s0)
    for i in 0..<kickLen {
      let dt = Double(i) / Double(sr)
      let f = 54.0 + 95.0 * exp(-dt * 28.0)
      let env = Float(exp(-dt * 16.0)) * 0.16
      buf[s0 + i] += Float(sin(2.0 * .pi * f * dt)) * env
    }
    // Synth pluck eighth-notes
    for sub in 0..<2 {
      let st = bt + Double(sub) * (beatInterval * 0.5)
      let p0 = Int(st * Double(sr))
      if p0 >= total { break }
      let f = arp[(step * 2 + sub) % arp.count]
      let pLen = min(Int(0.24 * Double(sr)), total - p0)
      for i in 0..<pLen {
        let dt = Double(i) / Double(sr)
        let env = Float(exp(-dt * 9.5)) * 0.075
        buf[p0 + i] += Float(sin(2.0 * .pi * f * dt) + 0.25 * sin(4.0 * .pi * f * dt)) * env
      }
    }
    bt += beatInterval
    step += 1
  }

  // Bright brassy chord stabs on scene transitions
  let cues: [Double] = [0.05, 3.6, 7.4, 11.0]
  let chord: [Double] = [523.25, 659.25, 783.99, 1046.50]
  for m in cues {
    for (ci, cf) in chord.enumerated() {
      let s0 = min(total - 1, Int((m + Double(ci) * 0.035) * Double(sr)))
      let len = min(Int(0.55 * Double(sr)), total - s0)
      for i in 0..<len {
        let dt = Double(i) / Double(sr)
        let env = Float(exp(-dt * 4.5)) * 0.11
        buf[s0 + i] += Float(sin(2.0 * .pi * cf * dt)) * env
      }
    }
  }

  let channels: UInt16 = 2
  let bps: UInt16 = 16
  let byteRate = UInt32(sr) * UInt32(channels) * UInt32(bps / 8)
  let dataBytes = UInt32(total) * UInt32(channels) * UInt32(bps / 8)
  var header = Data()
  header.append("RIFF".data(using: .ascii)!)
  var chunkSize = 36 + dataBytes
  header.append(Data(bytes: &chunkSize, count: 4))
  header.append("WAVEfmt ".data(using: .ascii)!)
  var sub1: UInt32 = 16
  var fmt: UInt16 = 1
  var ch = channels
  var sRate = UInt32(sr)
  var bRate = byteRate
  var align = channels * (bps / 8)
  var bits = bps
  header.append(Data(bytes: &sub1, count: 4))
  header.append(Data(bytes: &fmt, count: 2))
  header.append(Data(bytes: &ch, count: 2))
  header.append(Data(bytes: &sRate, count: 4))
  header.append(Data(bytes: &bRate, count: 4))
  header.append(Data(bytes: &align, count: 2))
  header.append(Data(bytes: &bits, count: 2))
  header.append("data".data(using: .ascii)!)
  var dSize = dataBytes
  header.append(Data(bytes: &dSize, count: 4))

  var pcm = Data(capacity: Int(dataBytes))
  for v in buf {
    let clamped = max(-0.95, min(0.95, v))
    var s16 = Int16(clamped * 32767.0)
    pcm.append(Data(bytes: &s16, count: 2))
    pcm.append(Data(bytes: &s16, count: 2))
  }
  var out = header
  out.append(pcm)
  try out.write(to: URL(fileURLWithPath: path))
}

func rgba(_ hex: UInt32, _ alpha: CGFloat = 1.0) -> NSColor {
  let r = CGFloat((hex >> 16) & 0xFF) / 255.0
  let g = CGFloat((hex >> 8) & 0xFF) / 255.0
  let b = CGFloat(hex & 0xFF) / 255.0
  return NSColor(srgbRed: r, green: g, blue: b, alpha: alpha)
}

func fillRound(_ ctx: CGContext, _ r: CGRect, _ rad: CGFloat, _ fill: NSColor, stroke: NSColor? = nil, lineW: CGFloat = 1.5) {
  let path = CGPath(roundedRect: r, cornerWidth: rad, cornerHeight: rad, transform: nil)
  ctx.addPath(path)
  ctx.setFillColor(fill.cgColor)
  ctx.fillPath()
  if let st = stroke {
    ctx.addPath(path)
    ctx.setStrokeColor(st.cgColor)
    ctx.setLineWidth(lineW)
    ctx.strokePath()
  }
}

func drawText(_ text: String, x: CGFloat, y: CGFloat, width: CGFloat, size: CGFloat, weight: NSFont.Weight, color: NSColor, align: NSTextAlignment = .center) {
  var fontSize = size
  let style = NSMutableParagraphStyle()
  style.alignment = align
  var attrs: [NSAttributedString.Key: Any] = [
    .font: NSFont.systemFont(ofSize: fontSize, weight: weight),
    .foregroundColor: color,
    .paragraphStyle: style,
  ]
  while fontSize > 8.5 && (text as NSString).size(withAttributes: attrs).width > width {
    fontSize -= 0.7
    attrs[.font] = NSFont.systemFont(ofSize: fontSize, weight: weight)
  }
  let sz = (text as NSString).size(withAttributes: attrs)
  (text as NSString).draw(in: CGRect(x: x, y: y - sz.height / 2, width: width, height: sz.height + 4), withAttributes: attrs)
}

func drawIcon(_ ctx: CGContext, x: CGFloat, y: CGFloat, size: CGFloat, radius: CGFloat) {
  ctx.saveGState()
  let rect = CGRect(x: x, y: y, width: size, height: size)
  let clip = CGPath(roundedRect: rect, cornerWidth: radius, cornerHeight: radius, transform: nil)
  ctx.addPath(clip)
  ctx.clip()
  // Flip locally because current NSGraphicsContext is flipped (top-left origin)
  ctx.translateBy(x: x, y: y + size)
  ctx.scaleBy(x: 1, y: -1)
  ctx.draw(iconCg, in: CGRect(x: 0, y: 0, width: size, height: size))
  ctx.restoreGState()
}

func drawShield(_ ctx: CGContext, cx: CGFloat, cy: CGFloat, c1: UInt32, c2: UInt32) {
  let w: CGFloat = 44
  let h: CGFloat = 48
  let left = CGRect(x: cx - w / 2, y: cy - h / 2, width: w / 2, height: h)
  let right = CGRect(x: cx, y: cy - h / 2, width: w / 2, height: h)
  ctx.saveGState()
  let shield = CGMutablePath()
  shield.move(to: CGPoint(x: cx, y: cy - h / 2))
  shield.addLine(to: CGPoint(x: cx + w / 2, y: cy - h / 2 + 9))
  shield.addLine(to: CGPoint(x: cx + w / 2, y: cy + 4))
  shield.addQuadCurve(to: CGPoint(x: cx, y: cy + h / 2), control: CGPoint(x: cx + w / 2 - 4, y: cy + h / 2 - 4))
  shield.addQuadCurve(to: CGPoint(x: cx - w / 2, y: cy + 4), control: CGPoint(x: cx - w / 2 + 4, y: cy + h / 2 - 4))
  shield.addLine(to: CGPoint(x: cx - w / 2, y: cy - h / 2 + 9))
  shield.closeSubpath()
  ctx.addPath(shield)
  ctx.clip()
  ctx.setFillColor(rgba(c1).cgColor)
  ctx.fill(left)
  ctx.setFillColor(rgba(c2).cgColor)
  ctx.fill(right)
  ctx.restoreGState()
  ctx.addPath(shield)
  ctx.setStrokeColor(rgba(0xFFFFFF, 0.35).cgColor)
  ctx.setLineWidth(1.8)
  ctx.strokePath()
}

func renderFrame(_ ctx: CGContext, t: Double) {
  ctx.saveGState()
  ctx.scaleBy(x: SCALE, y: SCALE)
  ctx.translateBy(x: 0, y: H)
  ctx.scaleBy(x: 1, y: -1)

  // Floodlight Obsidian backdrop
  ctx.setFillColor(rgba(0x07090E).cgColor)
  ctx.fill(CGRect(x: 0, y: 0, width: W, height: H))

  // Subtle animated top floodlight halo
  let pulse = CGFloat(0.18 + 0.05 * sin(t * 3.2))
  fillRound(ctx, CGRect(x: 30, y: -40, width: W - 60, height: 180), 90, rgba(0xFF5238, pulse))

  // Top brand header bar (all scenes)
  drawIcon(ctx, x: 24, y: 36, size: 28, radius: 7)
  drawText("GIBOL · FLOODLIGHT ARENA v3.0", x: 60, y: 50, width: 210, size: 10.5, weight: .heavy, color: rgba(0xCBD5E1), align: .left)
  fillRound(ctx, CGRect(x: W - 98, y: 38, width: 74, height: 24), 12, rgba(0xFF5238, 0.2), stroke: rgba(0xFF5238, 0.65), lineW: 1.2)
  drawText("GRATIS", x: W - 98, y: 50, width: 74, size: 10, weight: .black, color: rgba(0xFF7A66))

  if t < 3.6 {
    // SCENE 1: 15-Second Rapid-Pick Deck + Jagoan x2
    let local = CGFloat(min(1.0, t / 0.45))
    drawText("MODE CEPAT · < 15 DETIK", x: 24, y: 106, width: W - 48, size: 11, weight: .heavy, color: rgba(0xFF5238))
    drawText("Kunci Skor Pekan Ini", x: 24, y: 134, width: W - 48, size: 26, weight: .black, color: rgba(0xF8FAFC))
    drawText("Tanpa Login · Murni Adu Akurasi Skor", x: 24, y: 162, width: W - 48, size: 12.5, weight: .semibold, color: rgba(0x94A3B8))

    let cardY: CGFloat = 198 + (1.0 - local) * 18
    fillRound(ctx, CGRect(x: 22, y: cardY, width: W - 44, height: 280), 20, rgba(0x111520), stroke: rgba(0x263044), lineW: 1.6)
    drawText("SUPER LEAGUE · DERBY KLASIK · 19:00 WIB", x: 36, y: cardY + 28, width: W - 72, size: 10, weight: .heavy, color: rgba(0xFF5238))

    drawShield(ctx, cx: 78, cy: cardY + 96, c1: 0xF97316, c2: 0xFFFFFF)
    drawText("PSJ", x: 42, y: cardY + 136, width: 72, size: 15, weight: .black, color: rgba(0xF8FAFC))
    drawText("Persija", x: 42, y: cardY + 154, width: 72, size: 10.5, weight: .medium, color: rgba(0x94A3B8))

    let homeScore = t > 1.2 ? "2" : "1"
    fillRound(ctx, CGRect(x: 124, y: cardY + 68, width: 46, height: 56), 12, rgba(0x0B0E16), stroke: rgba(0xFF5238), lineW: 1.8)
    drawText(homeScore, x: 124, y: cardY + 96, width: 46, size: 26, weight: .black, color: rgba(0xFFFFFF))
    drawText(":", x: 170, y: cardY + 96, width: 20, size: 22, weight: .black, color: rgba(0x64748B))
    fillRound(ctx, CGRect(x: 190, y: cardY + 68, width: 46, height: 56), 12, rgba(0x0B0E16), stroke: rgba(0x2E3A52), lineW: 1.5)
    drawText("1", x: 190, y: cardY + 96, width: 46, size: 26, weight: .black, color: rgba(0xFFFFFF))

    drawShield(ctx, cx: 282, cy: cardY + 96, c1: 0x1D4ED8, c2: 0xFACC15)
    drawText("PSB", x: 246, y: cardY + 136, width: 72, size: 15, weight: .black, color: rgba(0xF8FAFC))
    drawText("Persib", x: 246, y: cardY + 154, width: 72, size: 10.5, weight: .medium, color: rgba(0x94A3B8))

    let jagoanOn = t > 1.8
    fillRound(ctx, CGRect(x: 38, y: cardY + 178, width: W - 76, height: 38), 11, jagoanOn ? rgba(0xFACC15, 0.18) : rgba(0x161C2B), stroke: jagoanOn ? rgba(0xFACC15) : rgba(0x475569), lineW: 1.5)
    drawText(jagoanOn ? "★ JAGOAN x2 AKTIF · POTENSI +10 POIN!" : "☆ Ketuk Bintang Jagoan (Poin x2)", x: 44, y: cardY + 197, width: W - 88, size: 11.5, weight: .heavy, color: jagoanOn ? rgba(0xFDE047) : rgba(0xCBD5E1))

    fillRound(ctx, CGRect(x: 38, y: cardY + 226, width: W - 76, height: 40), 11, rgba(0xFF5238))
    drawText("Kunci Skor & Geser Laga Berikutnya →", x: 44, y: cardY + 246, width: W - 88, size: 12.5, weight: .black, color: rgba(0xFFFFFF))

    drawText("Tepat +5 · Selisih +3 · Hasil +2 · Nyaris +1", x: 24, y: 526, width: W - 48, size: 11.5, weight: .bold, color: rgba(0x94A3B8))
  } else if t < 7.4 {
    // SCENE 2: 5-Shape Playoff Bracket Studio
    let dt = t - 3.6
    drawText("STUDIO BAGAN PLAYOFF RESMI", x: 24, y: 106, width: W - 48, size: 11, weight: .heavy, color: rgba(0xFF5238))
    drawText("5 Bentuk Turnamen Dunia", x: 24, y: 134, width: W - 48, size: 24, weight: .black, color: rgba(0xF8FAFC))
    drawText("M8 · UCL · NBA Playoff · BWF · Piala Asia", x: 24, y: 162, width: W - 48, size: 12, weight: .semibold, color: rgba(0x94A3B8))

    fillRound(ctx, CGRect(x: 22, y: 194, width: W - 44, height: 300), 20, rgba(0x111520), stroke: rgba(0x263044), lineW: 1.6)
    drawText("M8 WORLD CHAMPIONSHIP · DOUBLE ELIM", x: 36, y: 220, width: W - 72, size: 10, weight: .heavy, color: rgba(0xFACC15))

    // Semifinal slots
    let sfPairs: [(String, Bool, CGFloat)] = [
      ("#1 ONIC ID", true, 244),
      ("#4 Team Liquid ID", false, 280),
      ("#2 RRQ Hoshi", true, 336),
      ("#3 Selangor Red", false, 372),
    ]
    for (label, won, sy) in sfPairs {
      fillRound(ctx, CGRect(x: 36, y: sy, width: 138, height: 30), 8, won ? rgba(0xFF5238, 0.2) : rgba(0x0B0E16), stroke: won ? rgba(0xFF5238) : rgba(0x263044), lineW: 1.3)
      drawText(label, x: 44, y: sy + 15, width: 122, size: 10.5, weight: .bold, color: won ? rgba(0xFFFFFF) : rgba(0x94A3B8), align: .left)
    }

    // Orthogonal SVG-style connector paths
    ctx.setStrokeColor(rgba(0xFF5238).cgColor)
    ctx.setLineWidth(2.2)
    ctx.move(to: CGPoint(x: 174, y: 259))
    ctx.addLine(to: CGPoint(x: 192, y: 259))
    ctx.addLine(to: CGPoint(x: 192, y: 300))
    ctx.addLine(to: CGPoint(x: 206, y: 300))
    ctx.move(to: CGPoint(x: 174, y: 351))
    ctx.addLine(to: CGPoint(x: 192, y: 351))
    ctx.addLine(to: CGPoint(x: 192, y: 336))
    ctx.addLine(to: CGPoint(x: 206, y: 336))
    ctx.strokePath()

    // Grand final box
    let champLocked = dt > 1.1
    fillRound(ctx, CGRect(x: 206, y: 282, width: 118, height: 34), 9, champLocked ? rgba(0xFF5238, 0.26) : rgba(0x0B0E16), stroke: rgba(0xFF5238), lineW: 1.6)
    drawText("ONIC ID (4-2)", x: 212, y: 299, width: 106, size: 10.5, weight: .heavy, color: rgba(0xFFFFFF))
    fillRound(ctx, CGRect(x: 206, y: 322, width: 118, height: 34), 9, rgba(0x0B0E16), stroke: rgba(0x263044), lineW: 1.3)
    drawText("RRQ Hoshi", x: 212, y: 339, width: 106, size: 10.5, weight: .semibold, color: rgba(0x94A3B8))

    fillRound(ctx, CGRect(x: 36, y: 422, width: W - 72, height: 52), 12, rgba(0x10B981, 0.16), stroke: rgba(0x10B981, 0.55), lineW: 1.4)
    drawText("Preset 1-Tap: Unggulan · 2 Kejutan · Acak Chaos", x: 44, y: 440, width: W - 88, size: 11, weight: .heavy, color: rgba(0xA7F3D0))
    drawText("+ Ekspor Tiket Story 1080x1350 ke WA & IG!", x: 44, y: 458, width: W - 88, size: 10.5, weight: .semibold, color: rgba(0xD1FAE5))
  } else if t < 11.0 {
    // SCENE 3: Grup WhatsApp & Post-Kickoff Matrix Laga
    drawText("KLUB GRUP WHATSAPP PRIVAT", x: 24, y: 106, width: W - 48, size: 11, weight: .heavy, color: rgba(0xFF5238))
    drawText("Kartu Terbuka Pas Kick-Off!", x: 24, y: 134, width: W - 48, size: 23, weight: .black, color: rgba(0xF8FAFC))
    drawText("Anti Contek · Matrix Laga & Klasemen Musim", x: 24, y: 162, width: W - 48, size: 12, weight: .semibold, color: rgba(0x94A3B8))

    fillRound(ctx, CGRect(x: 22, y: 194, width: W - 44, height: 292), 20, rgba(0x111520), stroke: rgba(0x263044), lineW: 1.6)
    drawText("GRUP KANTOR JAKSEL · MATRIX LAGA LIVE", x: 36, y: 220, width: W - 72, size: 10, weight: .heavy, color: rgba(0xFF5238))

    let members: [(String, String, String, UInt32, CGFloat)] = [
      ("1. Raka P.", "PSJ 2 - 1 PSB ★", "TEPAT x2 · +10", 0xFACC15, 250),
      ("2. Dinda S.", "PSJ 1 - 0 PSB", "SELISIH · +3", 0x34D399, 304),
      ("3. Dimas K.", "PSJ 3 - 1 PSB", "HASIL · +2", 0x60A5FA, 358),
      ("4. Bayu A.", "PSJ 2 - 2 PSB", "NYARIS · +1", 0x94A3B8, 412),
    ]
    for (name, pick, badge, col, my) in members {
      fillRound(ctx, CGRect(x: 36, y: my, width: W - 72, height: 44), 11, rgba(0x0B0E16), stroke: rgba(0x232B3E), lineW: 1.2)
      drawText(name, x: 48, y: my + 22, width: 92, size: 11.5, weight: .bold, color: rgba(0xF8FAFC), align: .left)
      drawText(pick, x: 138, y: my + 22, width: 96, size: 11, weight: .heavy, color: rgba(0xCBD5E1))
      drawText(badge, x: 234, y: my + 22, width: 82, size: 9.5, weight: .black, color: rgba(col), align: .right)
    }
    drawText("1 Kode Undangan WA · Rollover Antar Turnamen", x: 24, y: 522, width: W - 48, size: 11.5, weight: .bold, color: rgba(0x94A3B8))
  } else {
    // SCENE 4: Official End-Card with Unmodified Gibol Icon
    drawIcon(ctx, x: (W - 104) / 2, y: 112, size: 104, radius: 24)
    drawText("Gibol", x: 24, y: 244, width: W - 48, size: 34, weight: .black, color: rgba(0xF8FAFC))
    drawText("Tebak Skor, Bagan Playoff & Klasemen", x: 24, y: 274, width: W - 48, size: 13.5, weight: .bold, color: rgba(0xFF5238))

    fillRound(ctx, CGRect(x: 28, y: 304, width: W - 56, height: 124), 16, rgba(0x111520), stroke: rgba(0x263044), lineW: 1.5)
    drawText("✓ 100% Gratis · Murni Adu Akurasi Skor", x: 40, y: 332, width: W - 80, size: 12, weight: .heavy, color: rgba(0x34D399))
    drawText("✓ Mode Cepat 15 Detik & Bagan 5 Format", x: 40, y: 366, width: W - 80, size: 12, weight: .heavy, color: rgba(0xF8FAFC))
    drawText("✓ Grup WhatsApp Privat & Tiket Story 9:16", x: 40, y: 400, width: W - 80, size: 12, weight: .heavy, color: rgba(0xF8FAFC))

    fillRound(ctx, CGRect(x: 28, y: 454, width: W - 56, height: 60), 16, rgba(0xFF5238))
    drawText("Main Gratis di gibol.co →", x: 36, y: 476, width: W - 72, size: 16, weight: .black, color: rgba(0xFFFFFF))
    drawText("Web · App Store · Google Play", x: 36, y: 498, width: W - 72, size: 10.5, weight: .bold, color: rgba(0xFFE4E6))

    drawText("KAS Studio · Jakarta Selatan · Zona WIB / SGT / AEST", x: 24, y: 556, width: W - 48, size: 10, weight: .semibold, color: rgba(0x64748B))
  }

  ctx.restoreGState()
}

let tmpDir = "/tmp/gibol-vid-\(UUID().uuidString)"
try FileManager.default.createDirectory(atPath: tmpDir, withIntermediateDirectories: true)
defer { try? FileManager.default.removeItem(atPath: tmpDir) }

let wavPath = "\(tmpDir)/audio.wav"
try writeArenaAudioWav(path: wavPath, duration: DURATION)

let cs = CGColorSpace(name: CGColorSpace.sRGB)!
let bytesPerRow = OUT_W * 4
var rawBuf = [UInt8](repeating: 0, count: bytesPerRow * OUT_H)

let proc = Process()
proc.executableURL = URL(fileURLWithPath: "/opt/homebrew/bin/ffmpeg")
proc.arguments = [
  "-y",
  "-loglevel", "error",
  "-f", "rawvideo",
  "-pix_fmt", "rgba",
  "-s", "\(OUT_W)x\(OUT_H)",
  "-r", "\(FPS)",
  "-i", "pipe:0",
  "-i", wavPath,
  "-c:v", "libx264",
  "-preset", "veryfast",
  "-crf", "21",
  "-pix_fmt", "yuv420p",
  "-movflags", "+faststart",
  "-c:a", "aac",
  "-b:a", "128k",
  "-shortest",
  finalMp4,
]
let pipe = Pipe()
proc.standardInput = pipe
try proc.run()

for frameIdx in 0..<TOTAL_FRAMES {
  let t = Double(frameIdx) / Double(FPS)
  rawBuf.withUnsafeMutableBytes { ptr in
    let ctx = CGContext(
      data: ptr.baseAddress,
      width: OUT_W,
      height: OUT_H,
      bitsPerComponent: 8,
      bytesPerRow: bytesPerRow,
      space: cs,
      bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    )!
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(cgContext: ctx, flipped: true)
    renderFrame(ctx, t: t)
    NSGraphicsContext.restoreGraphicsState()
  }
  let frameData = Data(bytes: rawBuf, count: rawBuf.count)
  try pipe.fileHandleForWriting.write(contentsOf: frameData)
}

try pipe.fileHandleForWriting.close()
proc.waitUntilExit()
if proc.terminationStatus != 0 {
  throw NSError(domain: "GibolVideoGen", code: Int(proc.terminationStatus))
}

let szKb = Double((try FileManager.default.attributesOfItem(atPath: finalMp4)[.size] as? NSNumber)?.intValue ?? 0) / 1024.0
print(String(format: "✅ Rendered Gibol 9:16 Video Ad: %@ (%.1f KB)", finalMp4, szKb))
