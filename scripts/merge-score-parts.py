#!/usr/bin/env python3
"""
Builds the sample scores in public/scores from docs/melodies: each song's guitar
file (chords and accompaniment) and its "- Mandolin 1" file (the tune) become one
two-part MusicXML score, so the app can show a mandolin and a guitar part of the
same piece.

    python3 -I scripts/merge-score-parts.py 1 2 3 5 9 10     (song numbers)

The conductor does not need this: he drops finished .musicxml / .mxl files into
public/scores. This is only for the demo files.
"""
import glob
import os
import re
import sys
import unicodedata
import zipfile

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
MELODIES = os.path.join(ROOT, 'docs', 'melodies')
OUT = os.path.join(ROOT, 'public', 'scores')


def read(path):
    z = zipfile.ZipFile(path)
    name = next(n for n in z.namelist() if n.endswith('musicxml') or n == 'score.xml')
    return z.read(name).decode('utf-8')


def slug(title):
    ascii_title = unicodedata.normalize('NFKD', title).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '-', ascii_title.lower()).strip('-')


def part_of(xml):
    score_part = re.search(r'<score-part id="P1">.*?</score-part>', xml, re.S).group(0)
    part = re.search(r'<part id="P1">.*</part>', xml, re.S).group(0)
    return score_part, part


def merge(number):
    files = glob.glob(os.path.join(MELODIES, '%02d *.mxl' % number))
    guitar = next(f for f in files if ' - ' not in os.path.basename(f))
    mandolin = next((f for f in files if f.endswith(' - Mandolin 1.mxl')), None)
    xml = read(guitar)
    if mandolin:
        g_sp, g_part = part_of(xml)
        m_sp, m_part = part_of(read(mandolin))
        m_sp = m_sp.replace('id="P1"', 'id="P2"').replace('P1-I1', 'P2-I1')
        m_part = m_part.replace('<part id="P1">', '<part id="P2">')
        xml = xml.replace('</part-list>', m_sp + '</part-list>')
        xml = xml.replace(g_part, g_part + '\n' + m_part)
    title = re.search(r'<work-title>(.*?)</work-title>', xml).group(1)
    path = os.path.join(OUT, '%02d-%s.musicxml' % (number, slug(title)))
    open(path, 'w', encoding='utf-8').write(xml)
    return path


def noapte():
    path = glob.glob(os.path.join(MELODIES, 'O noapte*.mxl'))[0]
    xml = read(path)
    if '<work-title>' not in xml:  # the file has no title
        xml = xml.replace('<identification>', '<work><work-title>O noapte preasfințită</work-title></work>\n  <identification>', 1)
    name = 'o-noapte-preasfintita'
    out = os.path.join(OUT, '%s.musicxml' % name)
    open(out, 'w', encoding='utf-8').write(xml)
    return out


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for n in sys.argv[1:]:
        print(noapte() if n == 'noapte' else merge(int(n)))
