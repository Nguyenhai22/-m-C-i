"""Run with python -m unittest discover -s shop. No real customers, emails or payments."""
import http.client
import json
from pathlib import Path
import tempfile
import threading
import unittest
from unittest.mock import patch
import accounts
import base64
import io
import r2_store
import setup_r2
import server


def fake_identity(endpoint, body=None, token=None):
    if endpoint=="signup":
        return {}
    if endpoint=="user":
        return {"id":token, "email":token, "email_confirmed_at":"verified"}
    return {"access_token":body["email"]}


class MemoryS3:
    def __init__(self):
        self.objects={}
        self.offline=False

    def put_object(self, Key, Body, **kwargs):
        if self.offline:
            raise OSError("Network unavailable")
        self.objects[Key]=Body

    def get_object(self, Key, Range, **kwargs):
        first,last=map(int,Range.removeprefix("bytes=").split("-"))
        data=self.objects[Key][first:last+1]
        return {"Body":io.BytesIO(data),"ContentLength":len(data)}

    def delete_object(self, Key, **kwargs):
        if self.offline:
            raise OSError("Network unavailable")
        self.objects.pop(Key,None)


def fake_bucket():
    bucket=object.__new__(r2_store.Bucket)
    bucket.name="shop-test"
    bucket.client=MemoryS3()
    return bucket


class StoreTest(unittest.TestCase):
    def setUp(self):
        folder=tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        directory=patch.object(server,"DATA",Path(folder.name))
        directory.start()
        self.addCleanup(directory.stop)
        auth=patch.object(accounts,"supabase",fake_identity)
        auth.start()
        self.addCleanup(auth.stop)
        accounts.attempts.clear()
        accounts.sessions.clear()
        app=server.ShopServer(("127.0.0.1",0),server.Handler)
        app.key=server.initialize()
        app.payment_key=(server.DATA/"payment-key").read_text()
        self.key=app.key
        self.payment={"revision":0,"confirmation":app.payment_key,"bankCode":"VCB","bankAccount":"123456","bankOwner":"TEST"}
        self.port=app.server_port
        threading.Thread(target=app.serve_forever,daemon=True).start()
        self.addCleanup(app.server_close)
        self.addCleanup(app.shutdown)
        self.admin={"Authorization":"Bearer "+self.api("admin/login",{"key":app.key})["session"]}
        self.order=dict(requestKey="example-test-0001",price=99000,template=1,names="T & H",venue="Cafe",date="2027-02-20")

    def api(self,path,payload=None,headers=None,status=200):
        conn=http.client.HTTPConnection("127.0.0.1",self.port,timeout=5)
        raw=isinstance(payload,bytes)
        data=payload if raw or payload is None else json.dumps(payload)
        conn.request("GET" if data is None else "POST","/shop/api/"+path,data,
                     {"Content-Type":"image/jpeg" if raw else "application/json",**(headers or {})})
        res=conn.getresponse()
        content=res.read()
        conn.close()
        self.assertEqual(status,res.status,(path,content[:160]))
        if res.getheader("Set-Cookie"):
            self.cookie={"Cookie":res.getheader("Set-Cookie").split(";")[0]}
        return json.loads(content) if "json" in res.getheader("Content-Type") else content

    def login(self,name):
        self.api("auth/login",dict(email=name+"@example.test",password="MockAccount"))
        return self.cookie

    def test_invitation_stylesheet(self):
        conn=http.client.HTTPConnection("127.0.0.1",self.port,timeout=5)
        try:
            conn.request("GET","/css/date-card.css")
            response=conn.getresponse()
            self.assertEqual(response.status,200)
            self.assertIn(b".dateCard",response.read())
        finally:
            conn.close()

    def test_music_catalog(self):
        for track in ["piano", "box", "acoustic", *(f"hn{i:02d}" for i in range(4,51)), "off", "upload"]:
            self.assertEqual(server.sanitize_extra({"music":track})["music"],track)
        for invalid in ("localPreview", "hn03", "hn51", "https://test", "blob:mock"):
            self.assertNotIn("music",server.sanitize_extra({"music":invalid}))
        self.api("admin/settings",self.payment,self.admin)
        owner=self.login("music")
        token=self.api("orders",dict(self.order,extra={"music":"hn50"}),owner)["token"]
        self.api("admin/paid",{"id":1,"days":2},self.admin)
        order=self.api("order/"+token,headers=owner)
        self.assertEqual(order["extra"]["music"],"hn50")
        edit=dict(self.order,version=0,published=True)
        self.api("edit/"+token,dict(edit,extra={"music":"upload"}),owner,403)
        self.api("edit/"+token,dict(edit,extra={"music":"hn04"}),owner)
        invite=self.api("invite/"+order["invite"])
        self.assertEqual(invite["extra"]["music"],"hn04")

    def test_signature_catalog(self):
        user=self.login("signature")
        self.api("admin/settings",self.payment,self.admin)
        catalog=self.api("catalog")
        for key in range(281,291):
            self.assertEqual(catalog["prices"][str(key)],399000)
            self.api("work/favorite",{"template":key,"saved":True},user)
        self.assertEqual(self.api("work/me",headers=user)["favorites"],list(range(281,291)))
        self.api("work/favorite",{"template":291,"saved":True},user,400)
        order=dict(self.order,template=290,price=399000,extra={"mode":"auto"})
        token=self.api("orders",order,user)["token"]
        self.api("admin/paid",{"id":1},self.admin)
        self.assertEqual(self.api("order/"+token,headers=user)["template"],290)

    def test_album_save_order(self):
        user=self.login("collector")
        for template,saved in [(28,True),(1,True),(7,True),(28,True)]:
            self.api("work/favorite",{"template":template,"saved":saved},user)
        self.assertEqual(self.api("work/me",headers=user)["favorites"],[28,1,7])
        for saved in (False,True):
            self.api("work/favorite",{"template":1,"saved":saved},user)
        self.assertEqual(self.api("work/me",headers=user)["favorites"],[28,7,1])

    def test_private_workspace_and_editor(self):
        self.api("admin/settings",self.payment,self.admin)
        user=self.login("owner")
        editor=self.login("partner")
        stranger=self.login("stranger")
        self.api("work/profile",{"name":"Owner","avatar":""},user)
        self.api("work/favorite",{"template":1,"saved":True},user)
        self.assertEqual(self.api("work/me",headers=user)["favorites"],[1])
        self.assertEqual(self.api("work/me",headers=editor)["favorites"],[])
        token=self.api("orders",dict(self.order,extra={"groomAccount":"example"}),user)["token"]
        self.api("admin/paid",{"id":1},self.admin)
        self.api("work/editor/"+token,{"email":"partner@example.test"},user)
        self.assertEqual(len(self.api("mine",headers=editor)["shared"]),1)
        self.api("order/"+token,headers=stranger,status=403)
        view=self.api("order/"+token,headers=editor)
        for k in ("bank_account","rsvps","invite","owner_email"):
            self.assertNotIn(k,view)
        self.assertNotIn("groomAccount",view["extra"])
        body=dict(self.order,version=0,published=False,slug="changed",extra={"groomAccount":"changed"})
        self.api("work/draft/"+token,body,editor)
        self.assertIsNone(self.api("work/studio/"+token,headers=user)["draft"])
        self.api("edit/"+token,body,editor)
        self.api("edit/"+token,body,user,409)
        check=self.api("order/"+token,headers=user)
        self.assertTrue(check["published"])
        self.assertEqual(check["slug"],"")
        self.assertEqual(check["extra"]["groomAccount"],"example")
        self.assertEqual(len(self.api("work/studio/"+token,headers=user)["history"]),1)
        self.api("work/editor/"+token,{"email":""},user)
        self.api("order/"+token,headers=editor,status=403)
        self.api("edit/"+token,dict(body,version=1),editor,403)
        for key,val in (("palette","jade"),("font","editorial"),("flow","photo-first")):
            self.api("edit/"+token,dict(body,version=1,template=280,extra={key:val}),user,403)
        self.assertEqual(self.api("order/"+token,headers=user)["template"],1)

    def test_resumable_and_recycle(self):
        self.api("admin/settings",self.payment,self.admin)
        owner=self.login("uploader")
        with server.closing(server.connect()) as db,db:
            db.execute("UPDATE products SET price=399000 WHERE id=1")
        token=self.api("orders",dict(self.order,price=399000),owner)["token"]
        self.api("admin/paid",{"id":1},self.admin)
        bucket=fake_bucket()
        with patch.object(server.ShopServer,"bucket",bucket):
            headers={**owner,"X-Version":"0","X-Upload":"example-test-0002","X-Parts":"2"}
            path="upload/"+token+"/film"
            first=b"0000ftyp"+bytes(1048576-8)
            self.api(path,b"end",{**headers,"X-Part":"1"},409)
            for _ in range(2):
                self.assertTrue(self.api(path,first,{**headers,"X-Part":"0"})["partial"])
            self.api(path,b"end",{**headers,"X-Part":"1"})
            self.api("edit/"+token,dict(remove="film",version=1,trash=True),owner)
            self.api("personal/"+token+"/film",headers=owner,status=404)
            item=self.api("work/studio/"+token,headers=owner)["trash"][0]
            self.assertEqual(self.api("work/me",headers=owner)["used"],len(first)+3)
            with server.closing(server.connect()) as db:
                r2_store.cleanup(db,bucket)
            self.api("work/restore/"+token,dict(version=2,id=item["id"]),owner)
            self.assertEqual(self.api("personal/"+token+"/film",headers=owner),first+b"end")
            self.api("edit/"+token,dict(remove="film",version=3,trash=True),owner)
            with server.closing(server.connect()) as db,db:
                db.execute("UPDATE recycle SET until_ts=0")
                server.workspace.cleanup(db)
                r2_store.cleanup(db,bucket)
            self.assertFalse(bucket.client.objects)

    def test_devices(self):
        first=self.login("connected")
        second=self.login("connected")
        other=self.login("another")
        devices=self.api("auth/devices",headers=first)["devices"]
        self.assertEqual(len(devices),2)
        key=next(d["id"] for d in devices if not d["current"])
        self.api("auth/revoke",{"id":key},other)
        self.api("mine",headers=second)
        self.api("auth/revoke",{"id":key},first)
        self.api("mine",headers=second,status=401)
        self.api("mine",headers=first)

    def test_price_boundaries_and_local_preview(self):
        import rentals
        for price,cap in zip((99000,149000,199000,249000,299000,349000,399000),(4,8,12,16,20,24,24)):
            self.assertEqual(rentals.album_limit(price),cap)
            for threshold,fields in [(149000,{"palette":"jade"}),(199000,{"font":"editorial"}),
                                     (249000,{"flow":"photo-first"}),(249000,{"intro":"movie"})]:
                if price>=threshold:
                    rentals.check_options(price,fields)
                else:
                    with self.assertRaises(accounts.Problem):
                        rentals.check_options(price,fields)
        with patch.object(accounts,"local_test_login",return_value={"id":"local","email":"local@example.test"}):
            user=self.login("local")
        token=self.api("orders",dict(self.order,package_price=399000),user)["token"]
        order=self.api("order/"+token,headers=user)
        self.assertEqual(order["package_price"],99000)
        self.api("upload/"+token+"/film",b"0000ftyp",{**user,"X-Version":"0"},403)

    def test_auth_recovery_flow(self):
        def provider(endpoint,body=None,token=None,method=None):
            if endpoint=="settings":
                return {"external":{"google":True}}
            if endpoint.startswith("recover?"):
                self.assertEqual(body["code_challenge_method"],"s256")
                return {}
            if endpoint=="token?grant_type=pkce":
                self.assertTrue(body["code_verifier"])
                return {"access_token":"account@example.test"}
            if method=="PUT":
                self.assertEqual(token,"account@example.test")
                return {}
            return fake_identity(endpoint,body,token)
        with patch.object(accounts,"supabase",provider):
            self.assertTrue(self.api("auth/providers")["google"])
            self.assertIn("provider=google",self.api("auth/google",{})["url"])
            self.api("auth/recover",{"email":"account@example.test"})
            self.assertTrue(self.api("auth/callback",{"code":"test-code"},self.cookie)["recovery"])
            self.api("auth/password",{"password":"example-test-password"},self.cookie)
            self.api("mine",headers=self.cookie,status=401)

    def test_r2_customer_media(self):
        bucket=fake_bucket()
        bucket.probe()
        self.assertFalse(bucket.client.objects)
        self.api("admin/settings",self.payment,self.admin)
        owner=self.login("cloud")
        image=(server.ROOT/"images"/"wedding-2-small.jpg").read_bytes()
        with patch.object(server.ShopServer,"bucket",bucket):
            order=dict(self.order,cover=base64.b64encode(image).decode(),template=2,price=199000)
            token=self.api("orders",order,owner)["token"]
            invite=self.api("order/"+token,headers=owner)["invite"]
            self.api("media/"+invite+"/cover",status=404)
            self.api("admin/paid",dict(id=1),self.admin)
            self.assertTrue(self.api("media/"+invite+"/cover"))
            video=b"0000ftypvideo-test"
            self.api("upload/"+token+"/film",video,{**owner,"X-Version":"0"})
            self.api("upload/"+token+"/music",b"ID3music",{**owner,"X-Version":"1"})
            self.api("upload/"+token+"/photo1",image,{**owner,"X-Version":"2"})
            self.assertEqual(self.api("personal/"+token+"/film",headers={**owner,"Range":"bytes=4-7"},status=206),b"ftyp")
            self.api("media/"+invite+"/film",headers={"Range":"bytes=60-"},status=416)
            stats=self.api("admin/overview",headers=self.admin)["storage"]
            self.assertEqual((stats["enabled"],stats["remote"],stats["local"]),(True,4,0))
            bucket.client.offline=True
            self.api("upload/"+token+"/film",b"0000ftypfailed",{**owner,"X-Version":"3"},503)
            self.assertEqual(self.api("media/"+invite+"/film"),video)
            bucket.client.offline=False
            self.api("upload/"+token+"/film",b"0000ftypnew",{**owner,"X-Version":"3"})
            self.api("edit/"+token,{"remove":"music","version":4},owner)
            with server.closing(server.connect()) as db:
                self.assertEqual(db.execute("SELECT sum(length(content)) FROM media").fetchone()[0],0)
                self.assertIsNone(db.execute("SELECT cover_jpeg FROM orders").fetchone()[0])
                # One interrupted PUT plus the replaced film and the removed song.
                self.assertEqual(db.execute("SELECT count(*) FROM retired_objects").fetchone()[0],3)
                bucket.client.offline=True
                r2_store.cleanup(db,bucket)
                bucket.client.offline=False
                r2_store.cleanup(db,bucket)
                self.assertEqual(len(bucket.client.objects),3)
                self.assertEqual(db.execute("SELECT bytes_used FROM owner_storage_with_wishes").fetchone()[0],
                                 sum(map(len,bucket.client.objects.values())))
                with db:
                    db.execute("UPDATE orders SET expires=1")
            self.api("media/"+invite+"/film",status=404)

    def test_r2_migration(self):
        bucket=fake_bucket()
        self.api("admin/settings",self.payment,self.admin)
        owner=self.login("migration")
        photo=(server.ROOT/"images"/"wedding-2-small.jpg").read_bytes()
        token=self.api("orders",dict(self.order,cover=base64.b64encode(photo).decode()),owner)["token"]
        self.api("admin/paid",dict(id=1),self.admin)
        invite=self.api("order/"+token,headers=owner)["invite"]
        self.api("upload/"+token+"/photo1",photo,{**owner,"X-Version":"0"})
        wish=io.BytesIO()
        server.Image.new("RGB",(32,32),"red").save(wish,"JPEG")
        self.api("rsvp/"+invite,dict(name="Mai",wish="Đẹp",picture=base64.b64encode(wish.getvalue()).decode()))
        old=self.api("media/"+invite+"/cover")
        with server.closing(server.connect()) as db:
            size=db.execute("SELECT bytes_used FROM owner_storage_with_wishes").fetchone()[0]
            with patch.object(bucket,"read",return_value=io.BytesIO(b"wrong data")):
                with self.assertRaises(accounts.Problem):
                    setup_r2.migrate(db,bucket)
            self.assertFalse(bucket.client.objects)
            self.assertEqual(self.api("media/"+invite+"/cover"),old)
            self.assertEqual(setup_r2.migrate(db,bucket),3)
            self.assertEqual(setup_r2.migrate(db,bucket),0)
            self.assertEqual(db.execute("SELECT bytes_used FROM owner_storage_with_wishes").fetchone()[0],size)
        with patch.object(server.ShopServer,"bucket",bucket):
            self.assertEqual(self.api("media/"+invite+"/cover"),old)
            self.assertTrue(self.api("media/"+invite+"/photo1"))
            self.api("wish-image/1",status=404)
            self.assertTrue(self.api("wish-image/1",headers=owner))

    def test_r2_private_config(self):
        config=dict(zip(r2_store.FIELDS,["a"*32,"shop-test","sample-access","example-value"]))
        r2_store.save_config(server.DATA,config)
        if server.os.name=="nt":
            self.assertNotIn(b"example-value",(server.DATA/r2_store.CONFIG).read_bytes())
        with patch.dict(server.os.environ,{},clear=False):
            for name in r2_store.FIELDS:
                server.os.environ.pop(name,None)
            bucket=r2_store.load(server.DATA)
            self.assertEqual(bucket.name,"shop-test")
            self.assertEqual(bucket.client.meta.region_name,"auto")
            self.assertEqual(bucket.client.meta.endpoint_url,"https://"+"a"*32+".r2.cloudflarestorage.com")
            from botocore.stub import Stubber, ANY
            with Stubber(bucket.client) as stub, patch.object(r2_store.secrets,"token_bytes",return_value=b"x"*32):
                params={"Bucket":"shop-test","Key":ANY}
                stub.add_response("put_object",{},dict(params,Body=b"x"*32,
                                  ContentType="application/octet-stream",CacheControl="private, no-store"))
                stub.add_response("get_object",{"ContentLength":29,"Body":io.BytesIO(b"x"*29)},
                                  dict(params,Range="bytes=2-30"))
                stub.add_response("delete_object",{},params)
                bucket.probe()
                stub.assert_no_pending_responses()

    def test_billing(self):
        self.api("admin/settings",self.payment,status=401)
        self.api("admin/settings",{},self.admin,403)
        self.api("admin/settings",self.payment,{**self.admin,"Origin":"https://another.example"},403)
        self.api("admin/settings",self.payment,self.admin)
        self.api("orders",self.order,status=401)
        customer=self.login("customer")
        self.api("orders",dict(self.order,price=0),customer,400)
        token=self.api("orders",dict(self.order,bankAccount="9876"),customer)["token"]
        self.api("admin/settings",dict(self.payment,bankAccount="6789"),self.admin,409)
        self.api("admin/settings",dict(self.payment,bankAccount="6789",revision=1),self.admin)
        self.assertEqual(self.api("order/"+token,headers=customer)["bank_account"],"123456")
        self.api("auth/logout",{},customer)
        self.api("order/"+token,headers=customer,status=401)

    def test_package_media(self):
        self.api("admin/settings",self.payment,self.admin)
        owner=self.login("package")
        self.api("orders",dict(self.order,extra={"intro":"movie"}),owner,403)
        token=self.api("orders",dict(self.order,package_price=399000),owner)["token"]
        self.api("admin/paid",{"id":1,"days":2},self.admin)
        headers={**owner,"X-Version":"0"}
        photo=(server.ROOT/"images"/"wedding-2-small.jpg").read_bytes()
        with server.closing(server.connect()) as db, db:
            db.execute("UPDATE products SET price=399000 WHERE id=1")
        order=self.api("order/"+token,headers=owner)
        self.assertEqual(order["package_price"],99000)
        self.assertEqual(self.api("invite/"+order["invite"])["package_price"],99000)
        for slot,body in [("film",b"0000ftyp"),("music",b"ID3"),("photo5",photo)]:
            self.api("upload/"+token+"/"+slot,body,headers,403)
        self.api("edit/"+token,dict(self.order,version=0,published=True,extra={"intro":"movie"}),owner,403)
        self.api("upload/"+token+"/photo4",photo,headers)
        high=self.api("orders",dict(self.order,price=399000,requestKey="example-test-0002"),owner)["token"]
        self.api("admin/paid",{"id":2,"days":2},self.admin)
        self.api("upload/"+high+"/photo24",photo,headers)
        self.api("upload/"+high+"/film",b"0000ftyp",{**owner,"X-Version":"1"})
        self.api("upload/"+high+"/music",b"ID3",{**owner,"X-Version":"2"})
        with server.closing(server.connect()) as db, db:
            db.execute("UPDATE orders SET package_price=NULL WHERE id=1")
        self.api("upload/"+token+"/photo24",photo,{**owner,"X-Version":"1"})

    def test_independent_rentals(self):
        self.api("admin/settings",self.payment,self.admin)
        self.assertTrue(self.api("auth/signup",dict(email="test@example.test",password="MockAccount"))["verify"])
        a,b=self.login("a"),self.login("b")
        first=self.api("orders",self.order,a)["token"]
        self.assertEqual(first,self.api("orders",self.order,a)["token"])
        second=self.api("orders",self.order,b)["token"]
        self.assertNotEqual(first,second)
        self.assertEqual(len(self.api("mine",headers=a)["orders"]),1)
        self.api("order/"+first,headers=b,status=403)
        invite=self.api("order/"+first,headers=a)["invite"]
        self.api("invite/"+invite,status=404)
        self.api("admin/paid",{"id":1},a,401)
        for i in (1,2):
            self.api("admin/paid",{"id":i,"days":2},self.admin)
        edit=dict(self.order,version=0,published=False,extra=dict(music="box",occasion="Lễ vu quy",photoFx="shine",tone="warm"))
        self.api("edit/"+first,edit,b,403)
        self.api("edit/"+first,edit,a)
        self.api("edit/"+first,edit,a,409)
        self.api("invite/"+invite,status=403)
        self.api("upload/"+first+"/cover",bytes.fromhex("ffd8ff00ffd9"),{**a,"X-Version":"1"},400)
        sample=(server.ROOT/"images"/"wedding-2-small.jpg").read_bytes()
        self.api("upload/"+first+"/cover",sample,{**a,"X-Version":"1"})
        self.api("personal/"+first+"/cover",headers=b,status=404)
        self.api("media/"+invite+"/cover",status=404)
        self.api("edit/"+first,dict(edit,published=True,version=2),a)
        self.assertEqual(self.api("invite/"+invite)["extra"],edit["extra"])
        image=self.api("media/"+invite+"/cover")
        self.assertEqual(image,server.check_jpeg(sample))
        import io
        with server.Image.open(io.BytesIO(image)) as result:
            self.assertFalse(result.getexif())
            self.assertEqual(result.width,680)
        self.api("admin/rental",dict(id=1,action="pause"),self.admin)
        self.api("invite/"+invite,status=403)
        self.api("admin/rental",dict(id=1,action="resume"),self.admin)
        self.api("rsvp/"+invite,dict(name="Khách"))
        with server.closing(server.connect()) as db, db:
            db.execute("UPDATE orders SET expires=1 WHERE id=1")
        self.api("invite/"+invite,status=410)
        self.api("rsvp/"+invite,dict(name="Khách"),status=410)
        self.api("cover/"+invite,status=404)
        self.api("edit/"+first,dict(edit,version=3),a,403)
        self.assertEqual(self.api("order/"+second,headers=b)["status"],"active")
        extend=dict(id=1,action="extend",days=10,previous=1)
        self.api("admin/rental",extend,self.admin)
        self.api("admin/rental",extend,self.admin,409)
        self.api("invite/"+invite)
        self.assertEqual(len(self.api("admin/orders",headers=self.admin)["orders"]),2)

    def test_personal_addresses(self):
        self.api("admin/settings",self.payment,self.admin)
        owner=self.login("chi")
        token=self.api("orders",self.order,owner)["token"]
        other=self.api("orders",dict(self.order,requestKey="second-order-123"),owner)["token"]
        for i in (1,2):
            self.api("admin/paid",dict(id=i),self.admin)
        entry=dict(self.order,names="Chi & An <V>",slug="chi-an",version=0,published=True,extra={})
        def page(path,status=200,method="GET"):
            conn=http.client.HTTPConnection("127.0.0.1",self.port)
            conn.request(method,"/"+path)
            response=conn.getresponse()
            data=response.read()
            conn.close()
            self.assertEqual(response.status,status)
            return data
        self.api("edit/"+token,entry,self.login("unauthorized"),403)
        for bad in ("shop","admin","foo/bar","a--b","abc"):
            self.api("edit/"+token,dict(entry,slug=bad),owner,400)
        self.api("edit/"+token,entry,owner)
        self.api("edit/"+other,entry,owner,409)
        self.assertEqual(self.api("order/"+other,headers=owner)["version"],0)
        self.assertEqual(self.api("order/"+token,headers=owner)["slug"],"chi-an")
        html=page("chi-an").decode()
        self.assertIn("Chi &amp; An &lt;V&gt;",html)
        self.assertIn('property="og:image"',html)
        self.assertNotIn(token,html)
        self.assertFalse(page("chi-an",method="HEAD"))
        photo=(server.ROOT/"images"/"wedding-2-small.jpg").read_bytes()
        self.api("upload/"+token+"/cover",photo,{**owner,"X-Version":"1"})
        page("chi-an/cover.jpg",404)
        self.api("edit/"+token,dict(entry,version=2,shareCover=True),owner)
        self.assertIn("chi-an/cover.jpg",page("chi-an").decode())
        self.assertTrue(page("chi-an/cover.jpg").startswith(bytes.fromhex("ffd8ff")))
        self.api("edit/"+token,dict(entry,version=3,slug="chi-an-2027"),owner)
        page("chi-an",404)
        self.api("edit/"+other,entry,owner,409)
        self.api("admin/rental",dict(id=1,action="pause"),self.admin)
        page("chi-an-2027",403)
        with patch.object(server.time,"time",return_value=server.time.time()+366*86400):
            page("chi-an-2027",410)

    def test_guest_photos_and_ranking(self):
        import io,base64
        self.assertEqual(self.api("catalog")["best"],[])
        self.api("admin/settings",self.payment,self.admin)
        owner=self.login("host")
        order=dict(self.order,template=251,price=self.api("catalog")["prices"]["251"])
        token=self.api("orders",order,owner)["token"]
        self.assertEqual(self.api("catalog")["best"],[])
        self.api("admin/paid",{"id":1},self.admin)
        self.assertEqual(self.api("catalog")["best"],[251])
        invite=self.api("order/"+token,headers=owner)["invite"]
        msg=dict(name="Mai",wish="Chúc mừng",picture="bad")
        self.api("rsvp/"+invite,msg,status=400)
        out=io.BytesIO()
        server.Image.new("RGB",(32,32),"red").save(out,"JPEG")
        msg["picture"]=base64.b64encode(out.getvalue()).decode()
        self.api("rsvp/"+invite,msg)
        self.assertNotIn("picture",self.api("invite/"+invite)["wishes"][0])
        key=self.api("order/"+token,headers=owner)["rsvps"][0]["picture"]
        path="wish-image/"+str(key)
        self.api(path,status=404)
        self.api(path,headers=self.login("other"),status=404)
        self.assertTrue(self.api(path,headers=owner))
        with server.closing(server.connect()) as db, db:
            self.assertGreater(db.execute("SELECT bytes_used FROM owner_storage_with_wishes").fetchone()[0],0)
            db.execute("UPDATE clients SET blocked=1")
        self.api(path,headers=owner,status=404)
        with server.closing(server.connect()) as db, db:
            db.execute("UPDATE clients SET blocked=0, quota=0")
        self.api("rsvp/"+invite,msg,status=400)
        self.api("admin/rental",dict(id=1,action="pause"),self.admin)
        self.api(path,headers=owner,status=404)

    def test_guest_totals_and_privacy(self):
        self.api("admin/settings",self.payment,self.admin)
        owner=self.login("host")
        token=self.api("orders",self.order,owner)["token"]
        self.api("admin/paid",{"id":1},self.admin)
        invite=self.api("order/"+token,headers=owner)["invite"]
        with server.closing(server.connect()) as db, db:
            db.executemany("INSERT INTO rsvps(invite,name,attendance) VALUES(?,?,'Sẽ đến chung vui')",[(invite,str(i)) for i in range(201)])
        self.api("rsvp/"+invite,dict(name="Mai",side="Nhà Gái",guests=7,phone="0012",wish="Chúc mừng"))
        self.api("rsvp/"+invite,dict(name="Hà",attendance="Rất tiếc bận mất rồi",guests=4))
        purchase=self.api("mine",headers=owner)["orders"][0]
        self.assertEqual((purchase["attending"],purchase["replies"]),(208,203))
        replies=self.api("order/"+token,headers=owner)["rsvps"]
        self.assertEqual(len(replies),203)
        self.assertEqual(replies[0]["guests"],0)
        self.assertEqual(replies[1]["phone"],"0012")
        wishes=self.api("invite/"+invite)["wishes"]
        self.assertEqual(len(wishes),1)
        self.assertFalse({"phone","attendance","guests"}.intersection(wishes[0]))

    def test_coupon_webhook_and_review(self):
        import os
        import secrets
        self.api("admin/settings",self.payment,self.admin)
        catalog=self.api("catalog")
        self.assertEqual(len(catalog["prices"]),290)
        for design in (221, 250, 251, 280, 281, 290):
            price=catalog["prices"][str(design)]
            self.assertEqual(self.api("quote",dict(self.order,template=design,price=price))["price"],price)
        coupon={"code":"HAMAY","percent":25,"end":"2099-01-01"}
        self.api("admin/coupon",coupon,self.admin)
        order=dict(self.order,coupon="HAMAY",template=220,price=catalog["prices"]["220"])
        total=self.api("quote",order)["price"]
        self.assertEqual(total,order["price"]*3//4)
        user=self.login("kim")
        self.api("orders",dict(order,total=1),user,400)
        token=self.api("orders",dict(order,total=total),user)["token"]
        self.assertEqual(self.api("order/"+token,headers=user)["package_price"],order["price"])
        payload=dict(id=100,transferType="in",gateway="Vietcombank",accountNumber="123456",
                     content="CK NG-1",transferAmount=total)
        api_key=secrets.token_urlsafe(32)
        headers={"Authorization":"Apikey "+api_key}
        path="webhooks/sepay"
        with patch.dict(os.environ,{"SEPAY_API_KEY":api_key,"SEPAY_GATEWAY":"Vietcombank","SEPAY_BANK_CODE":"VCB"}):
            self.api(path,payload,status=401)
            for wrong in ({"transferAmount":1},{"accountNumber":"123455"},{"transferType":"out"},
                          {"gateway":"Other"},{"content":"NG-1 NG-2"}):
                self.assertFalse(self.api(path,dict(payload,**wrong),headers)["activated"])
            self.assertFalse(self.api("order/"+token,headers=user)["paid"])
            self.assertTrue(self.api(path,payload,headers)["activated"])
            self.assertNotIn("activated",self.api(path,payload,headers))
        view=self.api("admin/overview",headers=self.admin)
        self.assertEqual(len(view["paid"]),1)
        self.assertTrue(view["paid"][0]["paid_at"])
        self.assertEqual(view["codes"][0]["uses"],1)
        self.api("review",dict(token=token,author="Kim",rating=5,body="OK",consent=True),user)
        self.assertFalse(self.api("public")["reviews"])
        self.api("admin/review",dict(id=1,approved=True),self.admin)
        self.assertEqual(self.api("public")["reviews"][0]["author"],"Kim")
        self.api("admin/coupon",dict(code="HAMAY",enabled=False),self.admin)
        self.api("quote",order,status=400)

    def test_storage_lock_reminders_and_backup(self):
        self.api("admin/settings",self.payment,self.admin)
        user=self.login("luan")
        token=self.api("orders",self.order,user)["token"]
        self.api("admin/paid",dict(id=1,days=7),self.admin)
        account=self.api("admin/overview",headers=self.admin)["accounts"][0]
        self.api("admin/client",dict(uid=account["uid"],quota=1,blocked=False),self.admin)
        import io
        out=io.BytesIO()
        server.Image.effect_noise((1500,1500),64).save(out,"JPEG",quality=82)
        sample=out.getvalue()
        self.assertTrue(1024*1024<len(sample)<2*1024*1024)
        self.api("upload/"+token+"/cover",sample,{**user,"X-Version":"0"},413)
        self.api("admin/client",dict(uid=account["uid"],quota=3,blocked=False),self.admin)
        self.api("upload/"+token+"/cover",sample,{**user,"X-Version":"0"})
        self.api("admin/client",dict(uid=account["uid"],quota=1,blocked=True),self.admin)
        self.api("mine",headers=user,status=403)
        self.api("edit/"+token,{},user,403)
        with patch.object(server.ops,"mail_ready",return_value=False):
            server.ops.notify_expiring(server.connect)
            server.ops.notify_expiring(server.connect)
        self.api("admin/backup",{},self.admin)
        view=self.api("admin/overview",headers=self.admin)
        self.assertEqual(view["accounts"][0]["used"],len(sample))
        self.assertEqual(view["reminders"],1)
        self.assertIsNotNone(view["backup"])
        from recover import recover
        source=server.DATA/"backups"/view["copies"][0]["name"]
        self.assertEqual(recover(source,server.DATA/"trial"),1)
        with self.assertRaises(FileExistsError):
            recover(source,server.DATA/"trial")
        with server.closing(server.sqlite3.connect(next((server.DATA/"backups").glob("*.sqlite")))) as db:
            self.assertEqual(db.execute("SELECT count(*) FROM orders").fetchone()[0],1)

    def test_admin_second_factor(self):
        settings={"confirmation":self.payment["confirmation"]}
        self.api("admin/enroll",{},self.admin,403)
        secret=self.api("admin/enroll",settings,self.admin)["secret"]
        otp=server.ops.pyotp.TOTP(secret)
        self.api("admin/enroll",dict(settings,otp=otp.now()),self.admin)
        self.api("admin/orders",headers=self.admin,status=401)
        self.api("admin/login",{"key":self.key},status=401)
        now=server.time.time()+35
        with patch.object(server.time,"time",return_value=now):
            login=dict(key=self.key,otp=otp.at(now))
            ticket=self.api("admin/login",login)["session"]
            self.api("admin/login",login,status=401)
            auth={"Authorization":"Bearer "+ticket}
            self.api("admin/orders",headers=auth)
            self.api("admin/settings",self.payment,auth,403)
            self.api("admin/settings",dict(self.payment,otp=login["otp"]),auth,403)
            with patch.object(server.time,"time",return_value=now+32):
                self.api("admin/settings",dict(self.payment,otp=otp.at(now+32)),auth)
                history=self.api("admin/orders",headers=auth)["paymentChanges"]
                self.assertEqual(len(history),1)
                self.assertNotIn(self.payment["bankAccount"],str(history))
            self.api("admin/logout",{},auth)
            self.api("admin/orders",headers=auth,status=401)
