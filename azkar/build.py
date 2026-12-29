# يبني أذكاري.js من data.js و quran.js و src.js
import os
H=os.path.dirname(os.path.abspath(__file__))
head='// Variables used by Scriptable.\n// These must be at the very top of the file. Do not edit.\n// icon-color: deep-green; icon-glyph: hands-praying;\n// أذكاري — الصباح والمساء وبعد الصلاة والنوم والاستيقاظ والسبحة. المصدر: حصن المسلم.\n'
body='\n'.join(open(os.path.join(H,f)).read() for f in ('data.js','quran.js','src.js'))
out=os.path.join(H,'أذكاري.js'); open(out,'w').write(head+body); print(out, len(head+body))
