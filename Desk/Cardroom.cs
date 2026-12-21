using System;
using System.IO;
using System.Drawing;
using System.Diagnostics;
using System.Windows.Forms;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
class Cardroom : Form {
    WebView2 view=new WebView2();
    string app=AppDomain.CurrentDomain.BaseDirectory;
    string test;
    FormWindowState oldState;
    Rectangle oldBounds;
    bool full;
    [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr handle);
    [STAThread] static void Main(string[] args) {
        try { SetProcessDpiAwarenessContext(new IntPtr(-4)); } catch {}
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new Cardroom(args));
    }
    Cardroom(string[] args) {
        Text="Cardroom  |  PC Components";
        StartPosition=FormStartPosition.CenterScreen;
        Size=new Size(1360,850);
        MinimumSize=new Size(900,600);
        BackColor=Color.FromArgb(19,36,32);
        if (args.Length==1 && args[0]=="--smoke") {
            test=Path.Combine(Directory.GetParent(app.TrimEnd('\\')).Parent.FullName,@"Desk\tests");
            Directory.CreateDirectory(test);
            StartPosition=FormStartPosition.Manual;
            Location=new Point(-3000,-2800);
            ShowInTaskbar=false;
        } else WindowState=FormWindowState.Maximized;
        Controls.Add(view);
        view.Dock=DockStyle.Fill;
        view.DefaultBackgroundColor=BackColor;
        Shown+=Init;
        FormClosed+=(s,e)=>view.Dispose();
    }
    void SetFull(bool on){
        if(on==full)return;
        full=on;
        if(on){
            oldState=WindowState;
            oldBounds=Bounds;
            var screen=Screen.FromControl(this);
            WindowState=FormWindowState.Normal;
            FormBorderStyle=FormBorderStyle.None;
            Bounds=screen.Bounds;
        }else{
            FormBorderStyle=FormBorderStyle.Sizable;
            Bounds=oldBounds;
            WindowState=oldState;
        }
    }
    async void Init(object sender,EventArgs args){
        string path=Path.Combine(app,"Play.html");
        try {
            var profile=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Cardroom","Player");
            if(test!=null)profile=Path.Combine(test,"test-profile");
            var env=await CoreWebView2Environment.CreateAsync(null,profile);
            await view.EnsureCoreWebView2Async(env);
            var browser=view.CoreWebView2;
            var settings=browser.Settings;
            settings.AreDefaultContextMenusEnabled=false;
            settings.AreDevToolsEnabled=false;
            settings.IsStatusBarEnabled=false;
            settings.IsZoomControlEnabled=false;
            settings.AreBrowserAcceleratorKeysEnabled=false;
            browser.ContainsFullScreenElementChanged+=(s,e)=>SetFull(browser.ContainsFullScreenElement);
            browser.NewWindowRequested+=(s,e)=>{
                e.Handled=true;
                Uri link;
                if(e.IsUserInitiated && Uri.TryCreate(e.Uri,UriKind.Absolute,out link)
                    && link.AbsoluteUri.StartsWith("https://raw.githubusercontent.com/randint000/pc-components/main/Models/",StringComparison.Ordinal)
                    && link.AbsolutePath.EndsWith(".blend",StringComparison.OrdinalIgnoreCase)){
                    try { Process.Start(new ProcessStartInfo(link.AbsoluteUri){UseShellExecute=true}); }
                    catch (Exception) { MessageBox.Show("Open the PC Components catalogue on GitHub to download this model.","Cardroom"); }
                }
            };
            var uri=new Uri(path).AbsoluteUri;
            browser.NavigationStarting+=(s,e)=>{if(!string.Equals(uri,e.Uri,StringComparison.OrdinalIgnoreCase))e.Cancel=true;};
            if(test!=null)await browser.AddScriptToExecuteOnDocumentCreatedAsync(@"localStorage.removeItem('cardroom-desk');window.logs=[]; const trap=s=>logs.push(String(s));addEventListener('error',e=>trap(e.message));console.error=(...args)=>trap(args.join(' '));window.nframes=0;requestAnimationFrame(function tick(){nframes++;requestAnimationFrame(tick)})");
            browser.Navigate(uri);
            view.Focus();
            if(test==null)return;
            string status="";
            for(int i=0;i<90;i++){
               await Task.Delay(600);
               status=await browser.ExecuteScriptAsync("document.querySelector('#loading')?.hidden && document.querySelector('#name').textContent");
               if(status.Contains("5090 Founders Edition")){
                   await Task.Delay(3000);
                   status+=await browser.ExecuteScriptAsync(@"[nframes,logs,document.querySelector('canvas').getContext('webgl2').getParameter(37446)]");
                   using(var f=File.Create(Path.Combine(test,"windows2.jpg")))await browser.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Jpeg,f);
                   await browser.ExecuteScriptAsync("document.querySelector('#inspect').click()");
                   await Task.Delay(2600);
                   using(var f=File.Create(Path.Combine(test,"win-inspect.jpg")))await browser.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Jpeg,f);
                   await browser.ExecuteScriptAsync("document.querySelector('#float').click()");
                   await Task.Delay(2200);
                   string floating=await browser.ExecuteScriptAsync("document.querySelector('#float').getAttribute('aria-pressed')==='true' && !document.querySelector('#studioTools').hidden");
                   if(floating!="true")throw new Exception("Float mode failed to open.");
                   using(var f=File.Create(Path.Combine(test,"win-float.jpg")))await browser.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Jpeg,f);
                   File.WriteAllText(Path.Combine(test,"smoke2.txt"),status+await browser.ExecuteScriptAsync("[nframes,logs,'Float']"));
                   Close();return;
               }
            }
            throw new Exception("Game startup timeout. "+status+" "+await browser.ExecuteScriptAsync("document.body?.innerText"));
        } catch(Exception e) {
            if(test!=null)File.WriteAllText(Path.Combine(test,"smoke.txt"),e.ToString());
            else if(!IsDisposed) {
                try { Process.Start(new ProcessStartInfo(path){UseShellExecute=true}); }
                catch { MessageBox.Show("Open Play.html in Chrome or Edge from the Cardroom folder.", Text); }
            }
            if(!IsDisposed)Close();
        }
    }
}
