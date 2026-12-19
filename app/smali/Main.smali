.class public Lstudio/sid/blackvm/Main;
.super Landroid/app/Activity;
.field public pending:Landroid/webkit/ValueCallback;
.field private view:Landroid/webkit/WebView;
.method public constructor <init>()V
.locals 0
invoke-direct {p0}, Landroid/app/Activity;-><init>()V
return-void
.end method
.method protected onCreate(Landroid/os/Bundle;)V
.locals 3
invoke-super {p0,p1}, Landroid/app/Activity;->onCreate(Landroid/os/Bundle;)V
new-instance v0, Landroid/webkit/WebView;
invoke-direct {v0,p0}, Landroid/webkit/WebView;-><init>(Landroid/content/Context;)V
iput-object v0,p0,Lstudio/sid/blackvm/Main;->view:Landroid/webkit/WebView;
invoke-virtual {v0}, Landroid/webkit/WebView;->getSettings()Landroid/webkit/WebSettings;
move-result-object v1
const/4 v2, 0x1
invoke-virtual {v1,v2}, Landroid/webkit/WebSettings;->setJavaScriptEnabled(Z)V
invoke-virtual {v1,v2}, Landroid/webkit/WebSettings;->setDomStorageEnabled(Z)V
const/4 v2, 0x0
invoke-virtual {v1,v2}, Landroid/webkit/WebSettings;->setAllowContentAccess(Z)V
invoke-virtual {v1,v2}, Landroid/webkit/WebSettings;->setAllowFileAccess(Z)V
new-instance v1,Lstudio/sid/blackvm/Picker;
invoke-direct {v1,p0}, Lstudio/sid/blackvm/Picker;-><init>(Lstudio/sid/blackvm/Main;)V
invoke-virtual {v0,v1}, Landroid/webkit/WebView;->setWebChromeClient(Landroid/webkit/WebChromeClient;)V
invoke-virtual {p0,v0}, Landroid/app/Activity;->setContentView(Landroid/view/View;)V
const-string v1,"file:///android_asset/index.html"
invoke-virtual {v0,v1}, Landroid/webkit/WebView;->loadUrl(Ljava/lang/String;)V
return-void
.end method
.method public onBackPressed()V
.locals 2
iget-object v0,p0,Lstudio/sid/blackvm/Main;->view:Landroid/webkit/WebView;
invoke-virtual {v0}, Landroid/webkit/WebView;->canGoBack()Z
move-result v1
if-eqz v1,:bye
invoke-virtual {v0}, Landroid/webkit/WebView;->goBack()V
return-void
:bye
invoke-super {p0}, Landroid/app/Activity;->onBackPressed()V
return-void
.end method
.method protected onActivityResult(IILandroid/content/Intent;)V
.locals 5
invoke-super {p0,p1,p2,p3}, Landroid/app/Activity;->onActivityResult(IILandroid/content/Intent;)V
const/16 v0,0x43
if-ne p1,v0,:end
iget-object v0,p0,Lstudio/sid/blackvm/Main;->pending:Landroid/webkit/ValueCallback;
if-eqz v0,:end
const/4 v1,0x0
iput-object v1,p0,Lstudio/sid/blackvm/Main;->pending:Landroid/webkit/ValueCallback;
const/4 v2,-0x1
if-ne p2,v2,:send
if-eqz p3,:send
invoke-virtual {p3}, Landroid/content/Intent;->getData()Landroid/net/Uri;
move-result-object v2
if-eqz v2,:send
invoke-virtual {v2}, Landroid/net/Uri;->getScheme()Ljava/lang/String;
move-result-object v3
const-string v4,"content"
invoke-virtual {v4,v3}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z
move-result v3
if-eqz v3,:send
const/4 v3,0x1
new-array v1,v3,[Landroid/net/Uri;
const/4 v3,0x0
aput-object v2,v1,v3
:send
invoke-interface {v0,v1}, Landroid/webkit/ValueCallback;->onReceiveValue(Ljava/lang/Object;)V
:end
return-void
.end method
