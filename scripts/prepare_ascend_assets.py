"""Prepare pinned Ascend visual dependencies locally. No patient data is sent."""
import io, json, os, posixpath, re, shutil, tarfile, tempfile
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1] / "static" / "ascend" / "assets"
BASE = "https://api.getlayers.ai/storage/v1/object/public/public/assets/ascend-d9857ad1f2"
MAX_BYTES = 100 * 1024 * 1024
def download(url):
    with urlopen(Request(url, headers={"User-Agent":"MindCare-Ascend-asset-build/1.0"}), timeout=90) as response:
        data = response.read(MAX_BYTES+1)
    if len(data)>MAX_BYTES or not data: raise ValueError("Invalid asset size: "+url)
    return data
def write(root, name, data):
    path=root/name
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_bytes(data)
def archive(url):
    return tarfile.open(fileobj=io.BytesIO(download(url)),mode="r:gz")
def get(t,name):
    f=t.extractfile("package/"+name)
    if not f: raise ValueError("Missing package file "+name)
    return f.read()
def main():
    ROOT.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=ROOT.parent) as tmp:
        root=Path(tmp)/"assets"
        root.mkdir()
        manifest={}
        with archive("https://registry.npmjs.org/three/-/three-0.143.0.tgz") as t:
            write(root,"three/build/three.module.js",get(t,"build/three.module.js"))
            write(root,"three/LICENSE",get(t,"LICENSE"))
            queue=["postprocessing/EffectComposer.js","postprocessing/RenderPass.js","postprocessing/UnrealBloomPass.js","postprocessing/ShaderPass.js","shaders/GammaCorrectionShader.js","shaders/CopyShader.js","loaders/GLTFLoader.js","loaders/DRACOLoader.js","controls/OrbitControls.js"]
            seen=set()
            while queue:
                name=queue.pop()
                if name in seen: continue
                seen.add(name)
                source=get(t,"examples/jsm/"+name).decode()
                module_path="three/examples/jsm/"+name
                relative=posixpath.relpath("three/build/three.module.js",posixpath.dirname(module_path))
                source=re.sub(r"""(['"])three\1""",lambda m:m.group(1)+relative+m.group(1),source)
                for dep in re.findall(r"""(?:from\s*|import\s*)['"](\.[^'"]+\.js)['"]""",source):
                    target=posixpath.normpath(posixpath.join(posixpath.dirname(name),dep))
                    if not target.startswith("../"): queue.append(target)
                write(root,module_path,source.encode())
            for name in ["draco_decoder.js","draco_wasm_wrapper.js","draco_decoder.wasm"]:
                write(root,"draco/"+name,download("https://www.gstatic.com/draco/versioned/decoders/1.5.5/"+name))
        with archive("https://registry.npmjs.org/lenis/-/lenis-1.3.23.tgz") as t:
            write(root,"lenis.mjs",get(t,"dist/lenis.mjs"))
            write(root,"LENIS-LICENSE",get(t,"LICENSE"))
        for name in ("planet.glb","planet-lights.glb","planet-clouds.png"):
            data=download(BASE+"/"+name)
            if name.endswith(".glb") and (data[:4]!=b"glTF" or len(data)<20): raise ValueError("Not a GLB: "+name)
            if name.endswith(".png") and data[:8]!=b"\x89PNG\r\n\x1a\n": raise ValueError("Not a PNG: "+name)
            write(root,name,data)
            manifest[name]={"bytes":len(data),"source":BASE+"/"+name}
        # Google Inter, same font family and requested weights; no runtime Google requests.
        css_url="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap"
        with urlopen(Request(css_url, headers={"User-Agent":"Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36"}),timeout=45) as res:
            css=res.read(1000000).decode()
        urls=list(dict.fromkeys(re.findall(r"url\((https://fonts.gstatic.com/[^)]+)\)",css)))
        if not urls: raise ValueError("Inter font CSS missing")
        for i,url in enumerate(urls):
            name=f"inter-{i}.woff2"
            data=download(url)
            if data[:4]!=b"wOF2": raise ValueError("Not WOFF2: "+url)
            write(root,name,data);css=css.replace(url,"./"+name)
        write(root,"inter.css",css.encode())
        write(root,"manifest.json",json.dumps(manifest,indent=2).encode())
        if ROOT.exists(): shutil.rmtree(ROOT)
        root.rename(ROOT)
    print("Ascend assets prepared:",json.dumps(manifest))
if __name__=="__main__": main()
