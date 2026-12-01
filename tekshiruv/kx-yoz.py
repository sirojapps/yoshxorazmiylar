# Ko'nikmalar xaritasini (v6 JSON) src/server/19-konikma-pasport-reja.js ichiga (keyin `node asbob/yig.js`) ixcham ko'rinishda yozadi (// <KX> ... // </KX> orasiga).
# python3 -I tekshiruv/kx-yoz.py <konikmalar-xaritasi-v6.json> <qoliplar-dump.json>
# Xarita faqat o'qiladi: baza o'zgarmaydi. Qolip holati: H hozir ruxsat etilgan, S shartli, C majburiy testdan chiqarilgan,
# I 2-chorakka o'tgach, T tuzatish chiqqach, N ruxsat etilmagan.
import json, sys, hashlib, re
j = json.load(open(sys.argv[1])); dump = json.load(open(sys.argv[2]))
H = {'hozir ruxsat etilgan': 'H', 'shartli ruxsat': 'S', 'majburiy testdan chiqarilgan': 'C', '2-chorakka o‘tgach ruxsat etiladi': 'I', 'tuzatish saytga chiqqach': 'T', 'ruxsat etilmagan': 'N'}
G = {'1': 1, '2': 2, '3': 3, '4': 4}
ix = {s['skill_id']: i for i, s in enumerate(j['konikmalar'])}
S = [[s['skill_id'], s['nom'], s['yonalish'], s['ilk_sinf'], [ix[o['skill_id']] for o in s['oldingi'] if o['tur'] == 'majburiy'], s['orgatadi'], ix[s['ota']] if s['ota'] else -1] for s in j['konikmalar']]
D = {}
for d in j['darslar']:
    l = d['lesson_id']; qs = sorted([q for q in j['qoliplar'] if q['lesson_id'] == l], key=lambda q: q['tartib'])
    names = [str(t.get('tn', '')) if isinstance(t, dict) else str(t) for t in dump[l]]
    assert len(qs) == len(names) == 40 and [q['tartib'] for q in qs] == list(range(1, 41)), l
    assert all(q['nom'] == n for q, n in zip(qs, names)), (l, [(q['nom'], n) for q, n in zip(qs, names) if q['nom'] != n][:2])
    D[l] = [d['nom'], d['grade_id'], [ix[q['asosiy_konikma']] for q in qs], ''.join(H[q['test_ruxsati']] for q in qs),
            [hashlib.sha1(n[:120].encode()).hexdigest()[:6] for n in names], ''.join(str(G[q['hovuz'][0]]) for q in qs)]
blok = '// <KX>\nconst KX = ' + json.dumps({'v': j['versiya'], 's': S, 'd': D}, ensure_ascii=False, separators=(',', ':')) + ';\n// </KX>'
for f in ('src/server/19-konikma-pasport-reja.js',):  # server.js va test-server.js keyin `node asbob/yig.js` bilan yig'iladi
    s = open(f).read(); assert s.count('// <KX>') == 1 and s.count('// </KX>') == 1, f
    s = re.sub(r'// <KX>.*?// </KX>', lambda m: blok, s, flags=re.S); open(f, 'w').write(s)
print('yozildi', len(blok), 'bayt;', len(S), 'ko‘nikma,', len(D), 'dars')
print('endi: node asbob/yig.js')
