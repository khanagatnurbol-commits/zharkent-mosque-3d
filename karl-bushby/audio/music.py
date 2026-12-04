import json,urllib.request
plan={"positive_global_styles":["cinematic documentary orchestral score","instrumental","strings, piano, low percussion, ambient pads"],
"negative_global_styles":["vocals","lyrics","EDM","pop"],
"sections":[
 {"section_name":"Mystery hook","positive_local_styles":["mysterious","ticking pulse","low drones","sparse piano"],"negative_local_styles":["loud"],"duration_ms":11000,"lines":[]},
 {"section_name":"Departure","positive_local_styles":["hopeful","building strings","steady walking rhythm"],"negative_local_styles":[],"duration_ms":14000,"lines":[]},
 {"section_name":"Jungle tension","positive_local_styles":["tense","tribal low drums","dark ostinato"],"negative_local_styles":[],"duration_ms":13000,"lines":[]},
 {"section_name":"Ice drama","positive_local_styles":["dramatic","cold","deep brass swells","tremolo strings"],"negative_local_styles":[],"duration_ms":10000,"lines":[]},
 {"section_name":"Detention heavy","positive_local_styles":["heavy","slow","somber cello","sparse"],"negative_local_styles":[],"duration_ms":10000,"lines":[]},
 {"section_name":"Struggle and endurance","positive_local_styles":["determined","driving rhythm","rising strings","epic"],"negative_local_styles":[],"duration_ms":16000,"lines":[]},
 {"section_name":"Emotional homecoming finale","positive_local_styles":["emotional","warm","uplifting","piano and full strings","resolving"],"negative_local_styles":[],"duration_ms":16000,"lines":[]}]}
req=urllib.request.Request('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192',data=json.dumps({'composition_plan':plan,'model_id':'music_v1'}).encode(),headers={'xi-api-key':'proxy-injected','Content-Type':'application/json'})
try: open('audio/music.mp3','wb').write(urllib.request.urlopen(req,timeout=600).read()); print('ok')
except urllib.error.HTTPError as e: print(e.code,e.read()[:500])
