"""Regenerate only the SVG symbols used by the student app, from a local lucide-static installation."""
import sys
from pathlib import Path
src=Path(sys.argv[1])
Path('docs/LICENSE-lucide').write_text((src/'LICENSE').read_text())
icons=[]
for name in "gamepad-2 trophy chess-knight git-fork git-branch share-2 users-round globe-2 sprout tablet watch headphones smile chevron-down chevron-right chevron-left arrow-right arrow-up arrow-left plus book-open book-open-text notebook-pen pen-line book-marked languages scroll-text spell-check audio-lines sparkles settings-2 sliders-horizontal volume-2 list-checks check x play pause skip-back skip-forward rotate-ccw repeat-2 library-big trash-2 copy history chart-no-axes-column calendar-days check-check circle-check circle-help circle-alert timer refresh-cw file-text clock-3 calculator pencil library circle-plus graduation-cap target sun moon cloud-sun music wand-sparkles settings save chevrons-right list-music undo-2 paw-print user-round headset brain circuit-board text-cursor-input folder-open layers star chart-spline upload download file-up search lightbulb bookmark calendar-check notebook-tabs alarm-clock monitor-slash eye-off moon-star touchpad ruler compass shapes square-function book-a sticky-note ellipsis list-plus grip-vertical menu panel-right-open flask-conical filter shuffle trending-up chart-column arrow-down list-restart mic circle-play circle-pause circle-stop clock audio-waveform folder-plus list-filter move-right square-pen archive rotate-cw crop image chevrons-left keyboard cloud-off monitor smartphone expand shrink lock-keyhole".split():
 f=src/'icons'/f'{name}.svg'
 if not f.exists():print(name);continue
 icons.append(f'<symbol viewBox="0 0 24 24" id="{name}">'+f.read_text().split('<svg')[1].split('>',1)[1].split('</svg>')[0]+'</symbol>')
Path('docs/art/icons.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg">'+''.join(dict.fromkeys(icons))+'</svg>')
