"""Compare each romaji string in the Japanese course with the reading OpenJTalk gives for its Japanese text.

    node build/japanese/readings.js > readings.json
    python build/japanese/check_readings.py readings.json

Prints every mismatch, so that the romaji, the Japanese or JP.SAY_FIX (vocab.js) can be fixed. A handful are expected:
names (Emma), Wi-Fi and grammar-table cells such as "da (or nothing)"."""
import json, re, sys, unicodedata
import pyopenjtalk

K = {}
_base = ('ア a イ i ウ u エ e オ o カ ka キ ki ク ku ケ ke コ ko サ sa シ shi ス su セ se ソ so タ ta チ chi ツ tsu テ te ト to '
         'ナ na ニ ni ヌ nu ネ ne ノ no ハ ha ヒ hi フ fu ヘ he ホ ho マ ma ミ mi ム mu メ me モ mo ヤ ya ユ yu ヨ yo '
         'ラ ra リ ri ル ru レ re ロ ro ワ wa ヲ o ン n ガ ga ギ gi グ gu ゲ ge ゴ go ザ za ジ ji ズ zu ゼ ze ゾ zo '
         'ダ da ヂ ji ヅ zu デ de ド do バ ba ビ bi ブ bu ベ be ボ bo パ pa ピ pi プ pu ペ pe ポ po ヴ vu').split()
for i in range(0, len(_base), 2):
    K[_base[i]] = _base[i + 1]
YO = {'ャ': 'a', 'ュ': 'u', 'ョ': 'o', 'ェ': 'e', 'ィ': 'i', 'ァ': 'a', 'ォ': 'o'}


def kata2ro(s):
    s = [c for c in s if c in K or c in YO or c in 'ッー']
    out, i = '', 0
    while i < len(s):
        c = s[i]
        if c == 'ッ':
            nxt = K.get(s[i + 1], '') if i + 1 < len(s) else ''
            out += 't' if nxt.startswith('ch') else nxt[:1]
        elif c == 'ー':
            m = re.search(r'[aiueo]$', out)
            out += m.group(0) if m else ''
        else:
            r = K.get(c, '')
            if i + 1 < len(s) and s[i + 1] in YO:
                v = YO[s[i + 1]]
                if r in ('shi', 'chi', 'ji'):
                    r = r[:-1] + v
                elif r == 'fu':
                    r = 'f' + v
                elif r in ('te', 'de') and s[i + 1] == 'ィ':
                    r = r[0] + 'i'
                else:
                    r = r[:-1] + 'y' + v if r.endswith('i') else r[:-1] + v
                i += 1
            out += r
        i += 1
    return out


def canon(ro):
    ro = unicodedata.normalize('NFC', ro.lower())
    for a, b in (('ā', 'aa'), ('ī', 'ii'), ('ū', 'uu'), ('ē', 'ee'), ('ō', 'oo')):
        ro = ro.replace(a, b)
    ro = re.sub(r'[^a-z]', '', ro)
    return ro.replace('ou', 'oo').replace('ei', 'ee').replace('wo', 'o')


def speech_text(item, fix):
    t = item['say'] or item['ja']
    for a, b in fix:
        t = t.replace(a, b)
    return t.strip()


if __name__ == '__main__':
    d = json.load(open(sys.argv[1]))
    seen, bad = set(), 0
    for it in d['items']:
        key = (it['ro'], it['ja'], it['say'])
        if key in seen:
            continue
        seen.add(key)
        reading = pyopenjtalk.g2p(speech_text(it, d['fix']), kana=True)
        if canon(it['ro']) != canon(kata2ro(reading)):
            bad += 1
            print(f"{it['src']} | {it['ro']} | {speech_text(it, d['fix'])} | reads {reading}")
    print('mismatches:', bad, 'of', len(seen))
