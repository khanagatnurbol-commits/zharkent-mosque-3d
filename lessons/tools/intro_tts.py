import json,urllib.request,base64,sys
V="KMUIPdxghSWOUWRT4NLe";OUT="/tmp/claude-0/s/897611222371/scratchpad/intro"
S={
"s1":["Бірінші сабақ. Бұл сабақта:","Claude-ты ашамыз,","мәзірдің бөлімдерімен танысамыз,","және өз жобамызды ашамыз.","Бастайық!"],
"s2":["Екінші сабақ. Бұл сабақта:","тарифті таңдаймыз,","және төлем жасаймыз.","Бар болғаны бес минут."],
"s3":["Үшінші сабақ. Бұл сабақта:","скилл файлдарын сақтаймыз,","оларды Claude-қа жүктейміз,","және бәрі істеп тұрғанын тексереміз.","Бастайық!"],
"gh":["Төртінші сабақ. Бұл сабақта:","GitHub не үшін керек екенін түсінеміз,","аккаунт ашамыз,","репозиторий жасаймыз,","Claude-ты GitHub-қа қосамыз,","репозиториймен сессия ашамыз,","файлдарды сақтап жібереміз,","және шаблондарды қосамыз."],
"s4":["Бесінші сабақ. Бұл сабақта:","ElevenLabs-қа тіркелеміз,","өз дауысымызды клондаймыз,","API кілтін жасаймыз,","және оны Claude-қа қауіпсіз байлаймыз."],
"s5":["Алтыншы сабақ. Бұл сабақта:","ортаны дайындаймыз,","сценарий аламыз,","оны бекітеміз,","стиль таңдаймыз,","дайын видеоны аламыз,","түзету сұраймыз,","және видеоны жариялаймыз."],
"ex":["Оныншы сабақ. Бұл сабақта:","рилстің құрылымын білеміз,","жақындатып, жылдам кесеміз,","қосымша кадрлар қоямыз,","мәтінді адамның артына қоямыз,","музыка мен эффект қосамыз,","ұзын видеодан клип жасаймыз,","экран жазбасынан туториал жасаймыз."],
"vm":["Тоғызыншы сабақ. Бұл сабақта:","шектеулерді білеміз,","камераны баптаймыз,","кіші видеоны чатқа жібереміз,","үлкенін Гугл Драйв арқылы жібереміз,","компьютерден жасау жолын көреміз,","монтаж жоспарын бекітеміз,","үлгі видеоны қолданамыз,","субтитрді таңдап, видеоны аламыз."],
"mt":["Сегізінші сабақ. Бұл сабақта:","монтаж скиллін жүктейміз,","барлық плагинді маркетплейс арқылы қосамыз,","бастау сөзін жібереміз,","және чек-листті тексереміз."],
"s6":["Жетінші сабақ. Бұл сабақта:","стильдерді салыстырамыз,","өз стилімізді жасаймыз,","кейіпкер ойлап табамыз,","үлгі сурет бойынша кейіпкер саламыз,","бәрін нұсқауларға сақтаймыз,","хук жазамыз,","және жаңа видеода қолданамыз."],
}
for k in sys.argv[1:] or S:
    segs=S[k];text=" ".join(segs)
    offs=[];o=0
    for x in segs: offs.append(o);o+=len(x)+1
    body=json.dumps({"text":text,"model_id":"eleven_v4","language_code":"kk"}).encode()
    r=urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{V}/with-timestamps?output_format=mp3_44100_128",data=body,headers={"xi-api-key":"proxy-injected","Content-Type":"application/json"})
    d=json.loads(urllib.request.urlopen(r,timeout=240).read())
    open(f"{OUT}/{k}.mp3","wb").write(base64.b64decode(d["audio_base64"]))
    al=d.get("normalized_alignment") or d["alignment"]
    ch=al["characters"];st=al["character_start_times_seconds"];en=al["character_end_times_seconds"]
    if "".join(ch)!=text: al=d["alignment"];ch=al["characters"];st=al["character_start_times_seconds"];en=al["character_end_times_seconds"]
    words=[];cur=None
    for c,a,b in zip(ch,st,en):
        if c.isspace():
            if cur: words.append(cur);cur=None
        else:
            if not cur: cur={"w":"","s":a}
            cur["w"]+=c;cur["e"]=b
    if cur: words.append(cur)
    segt=[st[min(o,len(st)-1)] for o in offs]
    json.dump({"segs":segs,"segt":segt,"words":words,"dur":en[-1]},open(f"{OUT}/{k}.json","w"),ensure_ascii=False)
    print(k,len(text),round(en[-1],1),[round(x,1) for x in segt])
