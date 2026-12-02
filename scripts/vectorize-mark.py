"""Trace the supplied flat brand artwork into a transparent vector mark."""
from pathlib import Path
from PIL import Image
from collections import defaultdict
import math

root=Path(__file__).resolve().parents[1]
im=Image.open(root/'public/images/becema-logo.png').convert('RGB')
w,h=im.size
blue={(x,y) for y in range(h) for x in range(w) if (lambda r,g,b:b>r*1.15 and b>g*1.05 and r<170 and g<180)(*im.getpixel((x,y)))}
edges=defaultdict(list)
for x,y in blue:
    if (x,y-1) not in blue:edges[(x,y)].append((x+1,y))
    if (x+1,y) not in blue:edges[(x+1,y)].append((x+1,y+1))
    if (x,y+1) not in blue:edges[(x+1,y+1)].append((x,y+1))
    if (x-1,y) not in blue:edges[(x,y+1)].append((x,y))
loops=[]
while edges:
    first=next(iter(edges));p=first;loop=[p]
    while True:
        q=edges[p].pop()
        if not edges[p]:del edges[p]
        p=q
        if p==first:break
        loop.append(p)
    if len(loop)>12:loops.append(loop)

def simplify(points,tolerance=.45):
    if len(points)<=2:return points
    ax,ay=points[0];bx,by=points[-1];den=math.hypot(bx-ax,by-ay)
    distances=[abs((by-ay)*x-(bx-ax)*y+bx*ay-by*ax)/den if den else math.hypot(x-ax,y-ay) for x,y in points]
    i=max(range(len(points)),key=lambda i:distances[i])
    if distances[i]>tolerance:return simplify(points[:i+1],tolerance)[:-1]+simplify(points[i:],tolerance)
    return [points[0],points[-1]]

paths=[]
for loop in loops:
    # Split a closed contour at its most distant vertex before simplifying.
    i=max(range(len(loop)),key=lambda i:(loop[i][0]-loop[0][0])**2+(loop[i][1]-loop[0][1])**2)
    p=simplify(loop[:i+1])+simplify(loop[i:]+[loop[0]])[1:]
    paths.append('M'+' '.join(f'{x},{y}' for x,y in p)+'Z')
xs=[x for x,y in blue];ys=[y for x,y in blue]
view=f'{min(xs)} {min(ys)} {max(xs)-min(xs)+1} {max(ys)-min(ys)+1}'
def cross(o,a,b):return (a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])
points=sorted(blue);lower=[];upper=[]
for p in points:
    while len(lower)>1 and cross(lower[-2],lower[-1],p)<=0:lower.pop()
    lower.append(p)
for p in reversed(points):
    while len(upper)>1 and cross(upper[-2],upper[-1],p)<=0:upper.pop()
    upper.append(p)
hull=lower[:-1]+upper[:-1]
base='M'+' '.join(f'{x},{y}' for x,y in hull)+'Z'
svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view}" fill="none"><title>Бецема</title><path fill="white" d="{base}"/><path fill="#0b2b83" fill-rule="evenodd" d="{" ".join(paths)}"/></svg>\n'
(root/'public/images/becema-logo.svg').write_text(svg)
print('Vector mark:',len(loops),'contours;',len(svg),'bytes; transparent background')
