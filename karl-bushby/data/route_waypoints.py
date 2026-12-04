# Approximate Goliath Expedition route (no public GPS track available).
# mode: land | ice | swim ; 'key' marks named points used by the timeline.
W=[
# --- South America (1998-2001)
(-70.91,-53.16,'land','punta'),(-69.22,-51.62,'land',None),(-67.50,-45.86,'land',None),(-68.06,-38.95,'land',None),
(-68.83,-32.89,'land',None),(-70.65,-33.45,'land','santiago'),(-71.25,-29.90,'land',None),(-70.33,-27.37,'land',None),
(-70.40,-23.65,'land','atacama'),(-70.30,-18.48,'land',None),(-71.54,-16.40,'land',None),(-77.04,-12.05,'land','lima'),
(-79.03,-8.11,'land',None),(-80.63,-5.19,'land',None),(-79.90,-2.19,'land',None),(-78.47,-0.18,'land','quito'),
(-77.28,1.21,'land',None),(-76.53,3.45,'land',None),(-75.57,6.25,'land',None),(-76.73,8.09,'land','darien_in'),
(-77.40,7.90,'land',None),(-77.69,8.16,'land',None),(-77.98,8.50,'land','meteti'),(-79.52,8.98,'land','panama'),
# --- Central America & Mexico (2001-2003)
(-82.43,8.43,'land',None),(-84.08,9.93,'land',None),(-86.25,12.13,'land',None),(-87.20,14.08,'land',None),
(-89.19,13.69,'land',None),(-90.51,14.63,'land',None),(-92.26,14.90,'land',None),(-96.72,17.06,'land',None),
(-99.13,19.43,'land','mexico'),(-103.35,20.66,'land',None),(-106.41,23.24,'land',None),(-110.95,29.07,'land',None),
# --- USA & Canada (2003-2005)
(-110.94,31.33,'land','usa'),(-112.07,33.45,'land',None),(-115.14,36.17,'land',None),(-117.0,40.0,'land',None),(-119.8,44.0,'land',None),
(-122.33,47.61,'land',None),(-123.12,49.28,'land','canada'),(-122.75,53.92,'land',None),(-128.0,58.4,'land',None),
(-135.05,60.72,'land',None),(-141.0,62.6,'land','alaska'),(-147.72,64.84,'land','fairbanks'),(-154.0,64.7,'land',None),
(-160.79,63.87,'land','unalakleet'),(-162.3,63.6,'ice','norton'),(-163.5,64.3,'land',None),(-165.41,64.50,'land','nome'),
(-167.0,65.2,'land',None),(-168.09,65.61,'land','wales'),
# --- Bering Strait on ice, March 2006 (roundabout ~240 km)
(-168.70,65.72,'ice',None),(-168.35,66.05,'ice',None),(-168.80,66.45,'ice',None),(-169.50,66.62,'ice',None),(-170.15,66.40,'ice',None),(-169.81,66.16,'ice','uelen'),
# --- Russia (2006-2017)
(-171.0,65.6,'land',None),(-176.0,66.0,'land',None),(179.0,66.32,'land',None),(172.0,67.2,'land',None),(166.44,68.05,'land','bilibino'),
(160.0,66.5,'land',None),(152.4,62.9,'land',None),(148.15,62.78,'land',None),(140.0,63.2,'land',None),(129.73,62.03,'land','yakutsk'),
(124.0,58.0,'land',None),(118.0,54.5,'land',None),(113.5,52.03,'land',None),(107.6,51.83,'land',None),(106.45,50.35,'land',None),
# --- Mongolia, China, Kazakhstan, Uzbekistan (2017-2019)
(106.92,47.92,'land','ub'),(100.72,46.19,'land',None),(96.25,46.37,'land',None),(91.6,46.0,'land','china'),
(87.62,43.82,'land',None),(80.42,44.20,'land','khorgos'),(76.89,43.24,'land','almaty'),(71.37,42.90,'land',None),
(69.60,42.32,'land','shymkent'),(69.24,41.30,'land','tashkent'),(66.96,39.65,'land',None),(64.42,39.77,'land','bukhara'),
# --- Kyzylkum to the Caspian (2024)
(62.0,41.2,'land',None),(59.60,42.46,'land',None),(56.5,44.2,'land',None),(55.20,45.30,'land','beyneu'),(52.85,43.35,'land',None),
(51.40,43.05,'land','caspian_start'),
# --- Caspian swim, ~288 km (approximate line)
(50.95,42.40,'swim',None),(50.55,41.60,'swim',None),(50.10,40.85,'swim',None),(49.86,40.40,'swim','baku'),
# --- Caucasus, Turkey, Europe (2024-2026)
(47.0,41.3,'land',None),(44.79,41.72,'land','tbilisi'),(42.7,41.6,'land',None),(41.63,41.64,'land',None),(39.72,41.00,'land',None),
(36.33,41.29,'land',None),(32.86,41.00,'land',None),(29.03,41.04,'land','bosporus'),(28.97,41.01,'land','istanbul'),
(27.0,41.8,'land',None),(25.6,42.6,'land',None),(26.1,44.43,'land',None),(23.6,45.8,'land',None),(21.2,45.75,'land',None),
(19.04,47.50,'land','budapest'),(17.11,48.15,'land',None),(16.37,48.21,'land',None),(13.0,48.6,'land',None),(11.58,48.14,'land',None),
(8.68,50.11,'land',None),(6.96,50.94,'land',None),(4.35,50.85,'land',None),(3.0,50.9,'land',None),(1.86,50.95,'land','calais'),
# --- English Channel swim, Oct 2026 (~34 km)
(1.31,51.10,'swim','dover'),
# --- England to Hull
(1.08,51.28,'land',None),(-0.12,51.51,'land',None),(-0.24,52.57,'land',None),(-0.54,53.23,'land',None),(-0.34,53.74,'land','hull'),
]
