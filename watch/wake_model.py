"""Pack ESP-SR 1.9.5 MultiNet6 into app flash so OTA needs no new partition."""
from pathlib import Path
from hashlib import sha256
import os, struct, json

here=Path(__file__).resolve().parent
source=Path(os.environ['ESP_SR'])/'model/multinet_model/mn6_cn'
expected={
 'mn6_data':'a2fbc1935df3032431f963c01a88bde725d0048e045eaf6b02d8f4495f428671',
 'mn6_index':'cd57e5b2bcd364ca9bdd5b886590715d3bd81e179ac072c0959935abb4b98981',
 '_MODEL_INFO_':'a292558227a95f415a0c0f3af1fdca639f5e87c4f51740161ec7997aed559651',
 'vocab':'7505578a7543455554a3d0a45cad7e2fd2f258097ba3b5f381d18d20d3f7ed51',
}
weights={name:(source/name).read_bytes() for name in expected}
for name,content in weights.items():
    if sha256(content).hexdigest()!=expected[name]:raise ValueError('Wrong ESP-SR version: '+name)
vocab={line.split()[0].lstrip('▁') for line in weights['vocab'].decode().splitlines()}
commands=[
 (1,'xiao fan tong xue'),
 (2,'xia yi ti'),
 (3,'zai ting yi bian'),
 (4,'gei ge ti shi'),
 (5,'liu dao ping ban'),
]
phrase=commands[0][1]
for _,cmd in commands:
    assert set(cmd.split())<=vocab
# Same file table as Espressif model/pack_model.py. Offline commands stay on-device.
command_table=''.join(f'{cid},{cmd}\n' for cid,cmd in commands).encode()
models={'mn6_cn':weights,'fst':{'commands_cn.txt':command_table}}
offset=4+sum(36+40*len(files) for files in models.values())
header=bytearray(struct.pack('<I',len(models)))
payload=bytearray()
for model,files in models.items():
    header.extend(struct.pack('<32sI',model.encode(),len(files)))
    for name,data in files.items():
        header.extend(struct.pack('<32sII',name.encode(),offset+len(payload),len(data)))
        payload.extend(data)
assert len(header)==offset
binary=here/'generated/wake.bin'
binary.parent.mkdir(exist_ok=True)
binary.write_bytes(header+payload)
asm='.pushsection .rodata.sail_wake,"a",@progbits\n.balign 16\n.global sail_wake\nsail_wake:\n.incbin "'+str(binary)+'"\n.popsection\n'
phrases_cpp=','.join(json.dumps(cmd) for _,cmd in commands)
(here/'SAIL/generatedWake.h').write_text('#pragma once\n// '+sha256(header+payload).hexdigest()+'\n'
    'extern "C" const unsigned char sail_wake[];\nasm('+json.dumps(asm)+');\n'
    'static const char wakePhrase[]="'+phrase+'";\n'
    '#define SAIL_VOICE_COMMANDS 5\n'
    'static const char *const wakePhrases[SAIL_VOICE_COMMANDS]={'+phrases_cpp+'};\n')
