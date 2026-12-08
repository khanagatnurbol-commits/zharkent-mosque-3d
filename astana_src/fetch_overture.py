import s3fs, pyarrow.dataset as ds, pyarrow.compute as pc, pyarrow.parquet as pq, sys, time
fs=s3fs.S3FileSystem(anon=True, client_kwargs={'region_name':'us-west-2'})
R='overturemaps-us-west-2/release/2026-11-18.0'
X0,X1,Y0,Y1=71.33,71.56,51.07,51.21
def get(theme,typ,cols,out):
    t=time.time()
    d=ds.dataset(f'{R}/theme={theme}/type={typ}/',filesystem=fs,format='parquet')
    f=(pc.field('bbox','xmin')<X1)&(pc.field('bbox','xmax')>X0)&(pc.field('bbox','ymin')<Y1)&(pc.field('bbox','ymax')>Y0)
    tb=d.to_table(columns=cols,filter=f)
    pq.write_table(tb,out); print(typ,tb.num_rows,round(time.time()-t),'s',flush=True)
get('transportation','segment',['id','geometry','subtype','class','names','subclass'],'data/segments.parquet')
get('base','water',['id','geometry','subtype','class','names'],'data/water.parquet')
get('base','land_use',['id','geometry','subtype','class','names'],'data/landuse.parquet')
get('buildings','building',['id','geometry','height','num_floors','names','class'],'data/buildings.parquet')
get('places','place',['id','geometry','names','categories'],'data/places.parquet')
