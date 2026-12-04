import math, datetime as dt
def sun(lat,lon,date,tz=5):
    # NOAA algorithm, returns sunrise, noon, sunset local (h)
    def calc(jd):
        T=(jd-2451545)/36525
        L0=(280.46646+T*(36000.76983+0.0003032*T))%360
        M=357.52911+T*(35999.05029-0.0001537*T)
        e=0.016708634-T*(0.000042037+0.0000001267*T)
        C=math.sin(math.radians(M))*(1.914602-T*(0.004817+0.000014*T))+math.sin(math.radians(2*M))*(0.019993-0.000101*T)+math.sin(math.radians(3*M))*0.000289
        om=125.04-1934.136*T; lam=L0+C-0.00569-0.00478*math.sin(math.radians(om))
        eps0=23+(26+((21.448-T*(46.815+T*(0.00059-T*0.001813))))/60)/60
        eps=eps0+0.00256*math.cos(math.radians(om))
        decl=math.degrees(math.asin(math.sin(math.radians(eps))*math.sin(math.radians(lam))))
        y=math.tan(math.radians(eps/2))**2
        eot=4*math.degrees(y*math.sin(2*math.radians(L0))-2*e*math.sin(math.radians(M))+4*e*y*math.sin(math.radians(M))*math.cos(2*math.radians(L0))-0.5*y*y*math.sin(4*math.radians(L0))-1.25*e*e*math.sin(2*math.radians(M)))
        return decl,eot
    jd=dt.date(*date).toordinal()+1721424.5+0.5-tz/24
    decl,eot=calc(jd)
    noon=720-4*lon-eot+tz*60
    ha=math.degrees(math.acos(math.cos(math.radians(90.833))/(math.cos(math.radians(lat))*math.cos(math.radians(decl)))-math.tan(math.radians(lat))*math.tan(math.radians(decl))))
    f=lambda m:f"{int(m//60):02d}:{int(round(m%60)):02d}" if round(m%60)<60 else f"{int(m//60)+1:02d}:00"
    return f(noon-4*ha),f(noon),f(noon+4*ha)
for n,la,lo in [("Oskemen",49.948,82.628),("Astana",51.169,71.449),("Almaty",43.238,76.889),("Aktau",43.651,51.198)]:
    print(n,sun(la,lo,(2026,12,22)))
