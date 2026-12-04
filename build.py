#!/usr/bin/env python3
from pathlib import Path
p=Path(__file__).parent
scripts=('rooms','renderer','compat','art','actors','audio','sim','stage','main')
body=(p/'src/shell.html').read_text()
bundle='\n'.join('<script>\n'+(p/f'src/{m}.js').read_text().replace('</script','<\\/script')+'\n</script>' for m in scripts)
(p/'index.html').write_text(body.replace('<!--FRACTURE_SCRIPTS-->',bundle))
print('Built index.html')
