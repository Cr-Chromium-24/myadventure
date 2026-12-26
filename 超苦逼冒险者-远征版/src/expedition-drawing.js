// 地图渲染层。视野与路线由 ExpAtlas 决定，这里只负责画图和坐标换算。
(function(global){
    'use strict';
    const A = ExpAtlas, W = ExpWorld;
    const colors = {plain:'#a2b969', forest:'#5a9265', ridge:'#aa9578', river:'#63b5bb', snow:'#d8e4da', marsh:'#81a481', waste:'#dca668'};
    const sprites = {
        station:[
            '     ##       ',
            '    #oo#  ##  ',
            '   #oyyo##bd# ',
            '  #oowyo##bb# ',
            ' #RRRRRRRRRR# ',
            '##############',
            ' #wyywwwwyyw# ',
            ' #wyyw##wyyw# ',
            ' #wwwwbbwwww# ',
            ' #TTTTbbTTTT# ',
            '##############'
        ],
        garden:[
            '    ######    ',
            '   #wA#wAA#   ',
            '  #wAA#wAAA#  ',
            ' #wAAA#AAAAA# ',
            '##############',
            '#wA#Aw#AA#AwA#',
            '#gA#RA#Ag#ARA#',
            '#Tg#Tg#gg#ggT#',
            '#TT#TT#TT#TTT#',
            '##############'
        ],
        bell:[
            '     ###     ',
            '    #oyo#    ',
            '  ###bbR###  ',
            ' #yywwwyooo# ',
            ' #ywwyyyoRR# ',
            ' #yyyooooRR# ',
            ' #yyooooRRR# ',
            '#yyyyyyyyooo#',
            '#############',
            '    #ooo#    ',
            '     ###     '
        ],
        find:[
            '    #####    ',
            '  ##yyyyy##  ',
            ' #ywyyyyyyo# ',
            ' #yy#####yo# ',
            '#yy##yyy##yo#',
            '#yyyyyy##yyo#',
            '#yyyyy##yyyo#',
            '#yyyy##yyyyo#',
            ' #yyyyyyyyo# ',
            ' #oyy##yyoo# ',
            '  ##ooooo##  ',
            '    #####    '
        ],
        brook:[
            '     ####     ',
            '  ###wwAA#    ',
            ' #ATTTT#ww#   ',
            ' #Tw#  #wA#   ',
            '  ##  #wAA#   ',
            '   ###wwA#    ',
            '  #wwAAT#  ## ',
            ' #wAATT####w# ',
            ' #AAwwwwAAT#  ',
            '  #ATTTTTT#   ',
            '   #######    '
        ],
        orchard:[
            '     ###     ',
            '   ##ggg##   ',
            '  #ggRgggg#  ',
            ' #gRggggRoT# ',
            '#ggggTTggTTT#',
            '#gToRgTgRggT#',
            ' #TgTTbTTgT# ',
            '  ###bb####  ',
            '    #ob#     ',
            '   ##ob###   ',
            '  #ggTTggg#  '
        ],
        pump:[
            '         ### ',
            '        #yy# ',
            '    ####yoR# ',
            ' ###yyoR##R# ',
            '#yyoR#### #  ',
            ' ###ddd#  #  ',
            ' # #d#d#  #  ',
            ' # #d#d#  #  ',
            '###d###d# #  ',
            '#R#d###d##R# ',
            '#yyyyyyyyyy# ',
            '############ '
        ],
        junk:[
            '  ###    ### ',
            ' #dw##  #ww# ',
            ' #wwdd##d#d# ',
            '  #dwwdd##d# ',
            '   #ddd##w#  ',
            ' ##d###dwd## ',
            '#RRR# #wwyyo#',
            '#yyy###d#RRR#',
            '#oodddd#oyyo#',
            ' ############'
        ],
        grave:[
            '    ####    ',
            '   #wwdd#   ',
            '  #wwwddd#  ',
            '  #ww#ddd#  ',
            '  #w###dd#  ',
            '  #ww#ddd#  ',
            '  #wwdddd#  ',
            ' ##wwdddd## ',
            '#gggggTTTTT#',
            ' ########## '
        ],
        skull:[
            '#    ####    #',
            '## ##wwww## ##',
            '#d#wwwwwwww#d#',
            ' ##wwwwwwww## ',
            '  #w##ww##w#  ',
            '  #w##ww##w#  ',
            '  #dwwoowwd#  ',
            '   #dw##wd#   ',
            '    #wddw#    ',
            '    #w##w#    ',
            '     ####     '
        ],
        flame:[
            '     ##    ',
            '     #o#   ',
            '  #  #yo#  ',
            ' #o##yyo## ',
            ' #oyyyoyo# ',
            '#oyyywyyyo#',
            '#Ryywwyyyo#',
            '#RoywwwyoR#',
            ' #RoyooyR# ',
            '  #######  '
        ],
        ice:[
            '    ###     ',
            '   #wwA#    ',
            '  #wwwwA#   ',
            '  #wAwTA### ',
            ' ##wAwTA#w# ',
            '#w##AwTA#A# ',
            '#AA#AwT#AT# ',
            ' #A#AwT#AT# ',
            ' ##wAAAAAT##',
            '#wAAAAATTTT#',
            ' ########## '
        ],
        walker:[
            '     ###      ',
            '    #ooR#     ',
            '   #ooRRR#    ',
            '   #yyyyy#    ',
            '  #ooooooo#   ',
            '   #bffbf#    ',
            '   ##fff#     ',
            '  #oRRRRRo##  ',
            ' #bbTyyT##o#  ',
            ' #bfTggTf##   ',
            '  ##bbbb# #   ',
            '   #y##y# #   ',
            '  ###  ###    '
        ],
        tent:[
            '     b b      ',
            '      b       ',
            '     #o##     ',
            '    #yyoo##   ',
            '    #yoyooo#  ',
            '   #yyooyoo#  ',
            '   #ybbooRRo# ',
            '  #yo##ooRRo# ',
            ' #yo###ooRRRo#',
            ' #yo###ooRRRo#',
            '#yo#####ooRRR#',
            '##############'
        ],
        town:[
            '      RRR     ',
            '      b       ',
            '     #R#      ',
            '    #RoR#     ',
            '    #www#     ',
            ' #R##w#w##R#  ',
            '#RoR#www#RoR# ',
            '#wwwwwwwwwww# ',
            '#w#ww###ww#w# ',
            '#wwww#b#wwww# ',
            '#ddwd#b#dwdd# ',
            '############# '
        ],
        signal:[
            '      o      ',
            '   y  y  y   ',
            '  y  #R#  y  ',
            '  y   #   y  ',
            '   y #w# y   ',
            '     #w#     ',
            '    #dwd#    ',
            '    ##w##    ',
            '   #dw#wd#   ',
            '   #w###w#   ',
            '  #d#   #d#  ',
            ' ############'
        ],
        car:[
            '    #######   ',
            '   #wAA#wA#   ',
            '  #wwAA#wAA#  ',
            ' #RooooRoooo##',
            '#oyooRoRoooyy#',
            '#R##RRRRRR##R#',
            '##dd######dd##',
            '  ##      ##  '
        ],
        train:[
            '    ######    ',
            '   #dddddd#   ',
            '   #AwwAww#   ',
            '   #AAwAAw#   ',
            '   #TTTTTT#   ',
            '   #TyyTyy#   ',
            '   #RRRRRR#   ',
            '    ######    ',
            '   #  ##  #   ',
            '  ##########  ',
            '  #        #  '
        ],
        plane:[
            '      ##      ',
            '     #ww#     ',
            '     #AA#     ',
            '    ##ww##    ',
            '  ##wwwwww##  ',
            '##wwwwwwwwww##',
            '#dd##wddw##dd#',
            ' ##  #ww#  ## ',
            '     #RR#     ',
            '   ##RRRR##   ',
            '   ########   '
        ],
        lock:[
            '   ####   ',
            '  #wwww#  ',
            '  #w##w#  ',
            '  #w##w#  ',
            ' ######## ',
            ' #yyyyyy# ',
            ' #yo##oy# ',
            ' #yo##oy# ',
            ' #oooooo# ',
            ' ######## '
        ],
        mine:[
            '    ###     ',
            '   #ddd#    ',
            '  #ddwwd#   ',
            ' #dwwdddd#  ',
            '#ddbbbbbbd# ',
            '#db#oooo#bd#',
            '#db######bd#',
            '#db######bd#',
            '#db##yy##bd#',
            '############'
        ],
        chest:[
            '  ########  ',
            ' #oyooooyo# ',
            '#ooyooooyoo#',
            '#ooyooooyoo#',
            '#####yy#####',
            '#bbby##ybbb#',
            '#boby##ybob#',
            '#ooyooooyoo#',
            '############'
        ]
    };
    const palette={'#':'#152f32',o:'#f29635',R:'#b2412a',y:'#ffcd5e',f:'#ffd692',b:'#69402e',T:'#218082',g:'#73b897',w:'#fff1cd',d:'#847965',A:'#7ecbd3'};
    const art={};
    function sprite(ctx,name,x,y,size){
        const map=sprites[name]||sprites.chest;
        if(!art[name]){
            const canvas=document.createElement('canvas');
            canvas.width=Math.max(...map.map(r=>r.length)); canvas.height=map.length;
            const brush=canvas.getContext('2d');
            map.forEach((row,i)=>row.split('').forEach((key,j)=>{
                if(!palette[key]) return;
                brush.fillStyle=palette[key]; brush.fillRect(j,i,1,1);
            }));
            art[name]=canvas;
        }
        const img=art[name], h=Math.round(size*img.height/img.width);
        ctx.drawImage(img,Math.round(x-size/2),Math.round(y-h/2),Math.round(size),h);
    }
    function path(ctx,points,color,width,dash) {
        ctx.beginPath();
        for (let i=0;i<points.length;i++){
            const p=points[i];
            if(i===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);
        }
        ctx.strokeStyle=color;ctx.lineWidth=width;
        if(dash)ctx.setLineDash(dash);
        ctx.stroke();
        if(dash)ctx.setLineDash([]);
    }
    function fill(ctx,x,y,w,h,color) {
        ctx.fillStyle=color;ctx.fillRect(x,y,w,h);
    }
    function tree(ctx,x,y,u) {
        fill(ctx,x-u*0.5,y-u,1.25*u,2*u,'#624c34');
        for(let a=0;a<3;a++){
            const w=1.6-a*0.33, top=y-u*(a*1.1+1);
            fill(ctx,x-w*u,top,2*w*u,u*1.1,'#1f5744');
            fill(ctx,x-(w-0.35)*u,top-u*.74,(w-0.35)*2*u,u,'#2a7250');
            fill(ctx,x-(w-0.35)*u,top-u*.74,(w-0.35)*u,u,'#76a353');
        }
        fill(ctx,x-.45*u,y-5*u,.9*u,u*1.1,'#4a8046');
    }
    function tile(c,t,x,y,size,rand) {
        const u=size/16, rect=(a,b,w,h,color)=>fill(c,x+u*a,y+u*b,w*u,h*u,color);
        fill(c,x,y,size+0.5,size+0.5,colors[t]);
        if (size<13) return;
        if(rand%4===0)rect(0,0,16,16,'#fcf0b311');
        if(rand%4===1)rect(0,0,16,16,'#1b414111');
        for(let i=0;i<4;i++){
            const v=(rand*(i+1)*37)%1000;
            rect(1+v%12,2+v%13,v%3+1,.75,i%2?'#e5efad60':'#34452133');
        }
        if(t==='forest') {
            tree(c,x+u*(4+rand%2),y+u*8,1.32*u);
            tree(c,x+u*11,y+u*10,1.62*u);
            tree(c,x+u*(6+rand%3),y+u*14,1.57*u);
        } else if(t==='ridge'){
            for(let i=0;i<7;i++) {
                rect(1+i,12-i*1.48,14-i*2,1.55,'#705f52');
                rect(1+i,12-i*1.48,7-i,1.55,i>3?'#f6eaca':'#d7bf90');
            }
        } else if(t==='river'||t==='marsh'){
            for(let i=0;i<3;i++) {
                const a=(rand+i*7)%8,b=3+i*4;
                rect(a,b,3,0.67,'#d1efde'); rect(a+3,b-.75,4,.64,'#d1efde');
                rect(a+2,b+1.3,5,.73,t==='river'?'#358b9e':'#4e8067');
            }
            if(t==='marsh'){rect(10,4,1,5,'#4d7350');rect(13,3,1,6,'#50603b');rect(13,1,1,3,'#9b5c30');}
        } else if(t==='waste'){
            rect(3,10,6,1,'#b28150');rect(2,11,10,1,'#efcb83');rect(9,7,4,1,'#b28150');
        } else if(t==='snow'){
            if(rand%3===0)tree(c,x+size/2,y+u*12,1.6*u);
            rect(6,5,4,1.5,'#f9f9eb'); rect(6,10,7,1,'#f9f9eb');
        } else {
            const a=3+rand%8,b=5+(rand>>3)%8;
            rect(a,b,1,2,'#719645');rect(a+1,b+1,2,1,'#719645');rect(a+3,b-1,1,2,'#719645');
            if(rand%4===0)rect(a+3,b-2,1,1,'#fff1a5');
        }
    }

    function layout(canvas,w,view){
        const width=canvas.clientWidth,height=canvas.clientHeight;
        const full=view.full;
        const size=full? Math.min((width-12)/A.W,(height-12)/A.H):view.size;
        const point=full?A.start:view.center || w.pos;
        const left=Math.round((width-size)/2-point.x*size);
        const top=Math.round((height-size)/2-point.y*size);
        const project=p=>({x:left+(p.x+.5)*size,y:top+(p.y+.5)*size});
        return {width,height,size,left,top,project};
    }
    function locate(canvas,w,view,clientX,clientY){
        const l=layout(canvas,w,view), r=canvas.getBoundingClientRect();
        const x=Math.floor((clientX-r.left-l.left)/l.size),y=Math.floor((clientY-r.top-l.top)/l.size);
        return A.inside(x,y)?{x,y}:null;
    }
    function draw(canvas,s,view,trip,progress) {
        const c=canvas.getContext('2d'),w=s.world;
        const {width,height,size,left,top,project}=layout(canvas,w,view);
        const dpi=Math.min(2,window.devicePixelRatio||1);
        if(!height||!width)return;
        if(canvas.width!==Math.round(width*dpi))canvas.width=Math.round(width*dpi);
        if(canvas.height!==Math.round(height*dpi))canvas.height=Math.round(height*dpi);
        c.setTransform(dpi,0,0,dpi,0,0);
        c.imageSmoothingEnabled=false;
        c.lineCap='round';c.lineJoin='round';
        fill(c,0,0,width,height,'#112b30');
        const visible=[];
        for(let j=Math.max(0,Math.floor(-top/size));j<A.H&&j*size+top<height;j++){
            for(let i=Math.max(0,Math.floor(-left/size));i<A.W&&i*size+left<width;i++){
                const k=A.key(i,j),x=i*size+left,y=j*size+top;
                const rand=(i*421+j*233+i*j*43+37)%191;
                if(w.seen[k]){
                    tile(c,A.terrain(i,j),x,y,size,rand);
                    visible.push({key:k,x:x+size/2,y:y+size/2,i,j});
                    if(!view.full){
                        c.strokeStyle='rgba(36,67,53,.25)';c.lineWidth=1;
                        c.strokeRect(x+.5,y+.5,size,size);
                    }
                } else {
                    const shade=Math.round(43+5*Math.sin(i*.6+j*.4)+3*Math.sin(i*.7-j*.5));
                    fill(c,x,y,size+.5,size+.5,'rgb('+(shade-19)+','+(shade+5)+','+(shade+9)+')');
                    if (!view.full) {
                        fill(c,x+.5,y+.5,size-1,size-1,'rgba(166,203,193,.033)');
                        if(rand%6===0){
                            fill(c,x+.3*size,y+.53*size,.35*size,1,'#bed5bf20');
                            fill(c,x+.42*size,y+.45*size,.32*size,1,'#bed5bf1e');
                        }
                        if(rand%5===0)fill(c,x+size*.5,y+size*.55,2,2,'#bed5bf30');
                    }
                }
            }
        }
        for (const name of ['roads','rails']){
            const layer=w[name], rail=name==='rails';
            const offset=k=>w.roads[k]&&w.rails[k]?(rail?1:-1)*size*.155:0;
            for (const cell of visible){
                if(!layer[cell.key])continue;
                const off=offset(cell.key);
                const p={x:cell.x+off,y:cell.y+off};
                const thick=Math.max(2,size*(rail?.18:.20));
                fill(c,p.x-thick/2,p.y-thick/2,thick,thick,rail?'#604737':'#f9de9c');
                for(const [dx,dy] of [[1,0],[-1,0],[0,-1],[0,1]]){
                    const neighbor=A.key(cell.i+dx,cell.j+dy);
                    if(!layer[neighbor])continue;
                    const mid=(off+offset(neighbor))/2;
                    const edge={x:cell.x+dx*size*.5+mid,y:cell.y+dy*size*.5+mid};
                    if(rail&&!view.full) {
                        c.lineCap='butt';
                        path(c,[p,edge],'#563f33',thick*1.4,[Math.max(2,thick*.29),thick*.56]);
                        c.lineCap='round';
                        path(c,[p,edge],'#312f2c',thick);
                        path(c,[p,edge],'#e1d8b8',thick*.7);
                        path(c,[p,edge],'#4e463e',thick*.37);
                    }else{
                        path(c,[p,edge],rail?'#3e3330':'#9d7246',thick+1);
                        path(c,[p,edge],rail?'#bdb19d':'#f6d999',thick*.72);
                    }
                }
            }
        }
        const active=trip && trip.path && trip.path.length;
        const track=active?[w.pos].concat(trip.path):[w.pos];
        const dots=track.map(project);
        if(active) {
            path(c,dots,'#273629a6',view.full?3:6);
            path(c,dots,'#fff2a6',view.full?1.7:3.5,[4,6]);
        }
        function ring(p,color) {
            c.lineWidth=view.full?1.5:2;
            c.strokeStyle=color;
            c.strokeRect(p.x-size*.5+1,p.y-size*.5+1,size-2,size-2);
        }
        if(view.target) ring(project(view.target),'#ffe481');
        if(view.hover) ring(project(view.hover),'#fff9d1');
        const labels=[];
        for (const cell of visible) {
            const discovery=ExpSurvey.at(cell.i,cell.j);
            if (!discovery)continue;
            if (w.surveys[cell.key]!==undefined) {
                if(!view.full&&!w.bases[cell.key]) {
                    path(c,[{x:cell.x-6,y:cell.y},{x:cell.x-2,y:cell.y+4},{x:cell.x+6,y:cell.y-4}],'#225548',3);
                }
            } else if(view.full) {
                fill(c,cell.x-1.5,cell.y-1.5,3,3,'#ffb43a');
            } else {
                const over=w.bases[cell.key] || w.marks[cell.key];
                sprite(c,'find',cell.x-(over?size*.2:0),cell.y-(over?size*.23:0),size*(over?.47:.6));
            }
        }
        const symbols={river:'brook',swamp:'brook',gulf:'brook',orchard:'orchard',scrapyard:'junk',
            oilField:'pump',grave:'grave',fire:'flame',ice:'ice',iceberg:'ice',mountain:'ice',
            dragon:'skull',dunguen:'skull',spiderPlace:'skull',robberPlace:'tent',den:'mine',
            switchyard:'station',rootwood:'orchard',brassPit:'mine',dayGarden:'garden',bellFerry:'bell',platformZero:'train'};
        for(const id in A.sites){
            const p=A.sites[id], xy=project(p),k=W.key(p);
            if(xy.x<0 || xy.y<0 || xy.x>width || xy.y>height || !W.known(s,id))continue;
            const locked=!!W.lockReason(s,id), selected=k===W.key(view.target||w.pos);
            const completed=w.radio.fixed[id] || (ExpSnow.stations[id] && ExpSnow.done(s,ExpSnow.stations[id].flag));
            if(view.full){
                fill(c,xy.x-3,xy.y-3,6,6,completed?'#7cebd8':locked?'#7d7260':W.signals[id]?'#ff9657':ExpSnow.stations[id]?'#a3dcff':'#ffe69c');
                if(selected)labels.push({p:xy,text:W.siteName(id),color:'#21493e'});
                continue;
            }
            if(!w.seen[k]){
                // 手绘地图只给出坐标，不透出迷雾下面的景观。
                c.beginPath();c.arc(xy.x,xy.y,Math.max(5,size*.19),0,2*Math.PI);
                c.fillStyle='#193b3b';c.fill();c.strokeStyle='#f8d98a';c.lineWidth=2;c.stroke();
                fill(c,xy.x-2,xy.y-2,4,4,'#f8d98a');
                if(selected||size>=32)labels.push({p:xy,text:W.siteName(id),color:'#39534a'});
                continue;
            }
            const icon=locked?'lock': symbols[id]?symbols[id]:W.signals[id]||id==='observatory'?'signal':
                /town|upgradePlace|goblinTown|fire|ice|ruins/.test(id)?'town':
                /mine|dunguen|copperRidge|mountain|den|grave|crater|dragon/.test(id)?'mine':'chest';
            fill(c,xy.x-size*.31,xy.y+size*.17,size*.62,size*.13,'#2a463971');
            if(!locked && ['forest','blackForest','rootwood'].includes(id)) {
                tree(c,xy.x-5,xy.y+3,size*.1); tree(c,xy.x+4,xy.y+size*.24,size*.13);
            } else sprite(c,icon,xy.x,xy.y-size*.10,size*(locked?.43:.77));
            if((!locked || selected) && (size>=32 || selected))labels.push({p:xy,text:W.siteName(id),color:completed?'#145049':locked?'#504c3d':'#193633'});
        }

        for(const cell of visible) {
            const k=cell.key,b=w.bases[k];
            if (w.marks[k]){
                const z=cell;
                fill(c,z.x-3,z.y-size*.34,2,size*.38,'#512e25');fill(c,z.x-1,z.y-size*.34,size*.25,Math.max(3,size*.18),'#d34631');
            }
            if (!b)continue;
            if(view.full){fill(c,cell.x-4,cell.y-4,8,8,'#f3793b');continue;}
            const onSite=A.siteAt(b.x,b.y)||(ExpSurvey.at(b.x,b.y)&&w.surveys[k]===undefined);
            sprite(c,'tent',cell.x+(onSite?size*.23:0),cell.y+(onSite?size*.17:0),size*(onSite?.53:.9));
            if(size>=32&&!onSite)labels.push({p:cell,text:b.name,color:'#784426'});
        }
        const groups={};
        for(const vehicle of w.vehicles){
            const k=W.key(vehicle);
            if(k===W.here(s)&&w.mode===vehicle.type)continue;
            if(!groups[k])groups[k]=[];
            if(!groups[k].some(v=>v.type===vehicle.type))groups[k].push(vehicle.type);
        }
        for(const group of Object.values(groups)){
            const dot=project(group[0]);
            if(view.full){fill(c,dot.x+1,dot.y-5,4,4,'#83e6f3');continue;}
            group.forEach((v,i)=>sprite(c,v.type,dot.x+size*(.36-i*.36),dot.y-size*.38,Math.max(7,size*.39)));
        }
        const index=Math.min(track.length-1,(progress||0)*(track.length-1));
        const prev=dots[Math.floor(index)],next=dots[Math.ceil(index)],t=index%1;
        const x=prev.x+(next.x-prev.x)*t, y=prev.y+(next.y-prev.y)*t;
        if(view.full) {
            c.beginPath();c.arc(x,y,5,0,2*Math.PI);c.fillStyle='#ff6649';c.fill();
            c.strokeStyle='#fff0c6';c.lineWidth=2;c.stroke();
        } else {
            const center={x,y};
            c.beginPath();c.arc(x,y,size*.43,0,2*Math.PI);c.fillStyle='#f9e3aa';c.fill();
            c.strokeStyle='#ad5031';c.lineWidth=2;c.stroke();
            sprite(c,w.mode==='walk'?'walker':w.mode,x,y-size*.12,size*.88);
            path(c,[{x:center.x-5,y:y-size*.70},{x:x,y:y-size*.61},{x:x+5,y:y-size*.70}],'#ef4824',3);
        }
        c.font='bold 12px "Microsoft YaHei", sans-serif';
        c.textAlign='center';c.textBaseline='middle';
        for(const label of labels) {
            const span=Math.ceil(c.measureText(label.text).width)+12;
            const cx=Math.max(span/2+1,Math.min(width-span/2-1,Math.round(label.p.x)));
            const cy=Math.round(label.p.y+(view.full?18:size*.54));
            if(cy>height-8||cy<8)continue;
            fill(c,cx-span/2,cy-9,span,19,label.color);
            c.fillStyle='#fff3cb';c.fillText(label.text,cx,cy+1);
        }
    }
    global.ExpDrawing = {draw,locate};
})(window);
