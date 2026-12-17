// Writes src/i18n/zh/pinyin.ts: every Chinese word used in the game, and how it sounds.
// Run by `npm run lang` on a Mac (it uses the system's own dictionary); the result is checked in, so nobody else needs to.
import Foundation

let root = URL(fileURLWithPath: CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : ".")
// words the dictionary reads the wrong way in these sentences
let fixes: [String: String] = [
  "长大": "zhǎng dà", "长得": "zhǎng de", "长长久久": "cháng cháng jiǔ jiǔ", "长城": "cháng chéng", "天长地久": "tiān cháng dì jiǔ", "越拉越长": "yuè lā yuè cháng",
  "还有": "hái yǒu", "还是": "hái shì", "还没": "hái méi", "还差": "hái chà", "还空着": "hái kōng zhe", "空着": "kōng zhe", "还得": "hái děi", "还行": "hái xíng", "还在": "hái zài", "还": "hái",
  "得有": "děi yǒu", "得给": "děi gěi", "得先": "děi xiān", "也得": "yě děi", "舍不得": "shě bu de", "觉得": "jué de", "数不过来": "shǔ bu guò lái", "数到": "shǔ dào", "数了": "shǔ le", "在数": "zài shǔ", "别数": "bié shǔ", "数台阶": "shǔ tái jiē",
  "了": "le", "的": "de", "着": "zhe", "地": "de", "得": "de", "吗": "ma", "吧": "ba", "呢": "ne", "啊": "a", "都": "dōu", "只": "zhǐ", "这只": "zhè zhī", "那只": "nà zhī", "一只": "yì zhī", "两只": "liǎng zhī", "三百只": "sān bǎi zhī", "另一只": "lìng yì zhī",
  "地方": "dì fang", "地球": "dì qiú", "地址": "dì zhǐ", "地铁": "dì tiě", "地图": "dì tú", "目的地": "mù dì dì", "当真": "dàng zhēn", "最长": "zuì cháng", "眼睛": "yǎn jing", "意思": "yì si", "朋友": "péng you", "朋友圈": "péng you quān",
  "非得": "fēi děi", "到得了": "dào de liǎo", "片儿": "piànr", "有空": "yǒu kòng", "告诉": "gào su", "时候": "shí hou", "姑娘": "gū niang", "热闹": "rè nao", "喜欢": "xǐ huan", "东西": "dōng xi", "谢谢": "xiè xie", "底下": "dǐ xia", "认得": "rèn de", "跑得": "pǎo de", "省得": "shěng de", "下巴": "xià ba", "妈妈": "mā ma", "嗯": "èn",
  "为": "wèi", "行": "xíng", "好": "hǎo", "重新": "chóng xīn", "重": "zhòng", "教我": "jiāo wǒ", "教了": "jiāo le", "教它们": "jiāo tā men", "曾": "céng", "便宜": "pián yi", "睡觉": "shuì jiào", "音乐": "yīn yuè", "快乐": "kuài lè", "银行": "yín háng",
  "当": "dāng", "种": "zhǒng", "种水田": "zhòng shuǐ tián", "干嘛": "gàn má", "没还": "méi huán", "大夫": "dài fu", "背包": "bēi bāo", "转": "zhuǎn", "少冰": "shǎo bīng", "落": "luò", "什么": "shén me", "奶奶": "nǎi nai", "行不行": "xíng bu xíng", "回来": "huí lái", "宀": "mián", "豕": "shǐ", "丁": "dīng", "咚": "dōng", "喵": "miāo", "泊": "bó",
]
let han = try! NSRegularExpression(pattern: "[\\u3400-\\u9fff]+")
let skip = ["pinyin.ts", "reading.ts", "strokes.ts"]
var count: [String: [String: Int]] = [:]
func read(_ word: String) -> String {
  let m = NSMutableString(string: word)
  CFStringTransform(m, nil, kCFStringTransformMandarinLatin, false)
  return m as String
}
let files = FileManager.default.enumerator(at: root.appendingPathComponent("src"), includingPropertiesForKeys: nil)!
for case let f as URL in files where f.pathExtension == "ts" && !skip.contains(f.lastPathComponent) {
  guard let text = try? String(contentsOf: f, encoding: .utf8) else { continue }
  let ns = text as NSString
  for m in han.matches(in: text, range: NSRange(location: 0, length: ns.length)) {
    let run = ns.substring(with: m.range) as NSString
    let tk = CFStringTokenizerCreate(nil, run, CFRange(location: 0, length: run.length), kCFStringTokenizerUnitWord, Locale(identifier: "zh-Hans") as CFLocale)
    while CFStringTokenizerAdvanceToNextToken(tk) != [] {
      let r = CFStringTokenizerGetCurrentTokenRange(tk)
      let w = run.substring(with: NSRange(location: r.location, length: r.length))
      count[w, default: [:]][read(w), default: 0] += 1
      for ch in w { let s = String(ch); count[s, default: [:]][read(s), default: 0] += 1 }
    }
  }
}
var out: [String: String] = [:]
for (w, c) in count { out[w] = c.max { $0.value < $1.value }!.key }
for (w, p) in out where w.count > 1 && w.hasSuffix("子") && !["电子", "王子", "女子"].contains(w) { out[w] = String(p.dropLast(2)) + "zi" }
for (w, p) in fixes { out[w] = p }
var s = "/** Written by scripts/pinyin.swift. Don't edit: add a correction there instead. */\nexport const PINYIN: Record<string, string> = {\n"
for w in out.keys.sorted() { s += "  \(w): '\(out[w]!.replacingOccurrences(of: "'", with: ""))',\n" }
try! (s + "};\n").write(to: root.appendingPathComponent("src/i18n/zh/pinyin.ts"), atomically: true, encoding: .utf8)
print("\(out.count) words")
