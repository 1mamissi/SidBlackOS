.class public Lstudio/sid/blackvm/Picker;
.super Landroid/webkit/WebChromeClient;
.field private host:Lstudio/sid/blackvm/Main;
.method public constructor <init>(Lstudio/sid/blackvm/Main;)V
.locals 0
invoke-direct {p0}, Landroid/webkit/WebChromeClient;-><init>()V
iput-object p1,p0,Lstudio/sid/blackvm/Picker;->host:Lstudio/sid/blackvm/Main;
return-void
.end method
.method public onShowFileChooser(Landroid/webkit/WebView;Landroid/webkit/ValueCallback;Landroid/webkit/WebChromeClient$FileChooserParams;)Z
.locals 4
iget-object v0,p0,Lstudio/sid/blackvm/Picker;->host:Lstudio/sid/blackvm/Main;
iget-object v1,v0,Lstudio/sid/blackvm/Main;->pending:Landroid/webkit/ValueCallback;
if-eqz v1,:begin
const/4 v2,0x0
invoke-interface {v1,v2}, Landroid/webkit/ValueCallback;->onReceiveValue(Ljava/lang/Object;)V
:begin
iput-object p2,v0,Lstudio/sid/blackvm/Main;->pending:Landroid/webkit/ValueCallback;
new-instance v1,Landroid/content/Intent;
const-string v2,"android.intent.action.OPEN_DOCUMENT"
invoke-direct {v1,v2}, Landroid/content/Intent;-><init>(Ljava/lang/String;)V
const-string v2,"android.intent.category.OPENABLE"
invoke-virtual {v1,v2}, Landroid/content/Intent;->addCategory(Ljava/lang/String;)Landroid/content/Intent;
const-string v2,"*/*"
invoke-virtual {v1,v2}, Landroid/content/Intent;->setType(Ljava/lang/String;)Landroid/content/Intent;
const-string v2,"android.intent.extra.LOCAL_ONLY"
const/4 v3,0x1
invoke-virtual {v1,v2,v3}, Landroid/content/Intent;->putExtra(Ljava/lang/String;Z)Landroid/content/Intent;
const/16 v2,0x43
:try_start
invoke-virtual {v0,v1,v2}, Landroid/app/Activity;->startActivityForResult(Landroid/content/Intent;I)V
:try_end
.catch Landroid/content/ActivityNotFoundException; {:try_start .. :try_end} :no
return v3
:no
move-exception v1
const/4 v2,0x0
iput-object v2,v0,Lstudio/sid/blackvm/Main;->pending:Landroid/webkit/ValueCallback;
invoke-interface {p2,v2}, Landroid/webkit/ValueCallback;->onReceiveValue(Ljava/lang/Object;)V
return v3
.end method
