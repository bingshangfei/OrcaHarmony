import { displayEndpoint, PairingOffer, readPairing } from '../core/pairing';
import { DirectConnector, LinkNotice } from '../core/transport';
import { WorkbenchItem } from '../core/types';

@Entry
@Component
struct Index {
  @State private page: string = 'home';
  @State private pairingText: string = '';
  @State private pairingError: string = '';
  @State private preview?: PairingOffer = undefined;
  @State private relayCopy: string = '';
  @State private connection: string = 'idle';
  @State private connectionCopy: string = 'No desktop linked yet.';
  @State private items: WorkbenchItem[] = [];
  @State private chosen: string = '';
  @State private alert: string = '';
  private connector: DirectConnector = new DirectConnector();

  aboutToDisappear(): void {
    this.connector.close();
  }

  private notice(event: LinkNotice): void {
    if (event.kind === 'opening' || event.kind === 'handshaking' || event.kind === 'authenticating') {
      this.connection = event.kind;
      this.connectionCopy = event.message;
    } else if (event.kind === 'live') {
      this.connection = 'online';
      this.connectionCopy = event.message;
    } else if (event.kind === 'catalogue') {
      this.items = event.items;
      this.chosen = this.items.length > 0 ? this.items[0].id : '';
    } else if (event.kind === 'failure') {
      this.connection = 'error';
      this.connectionCopy = event.message;
      this.alert = event.message;
    }
  }

  private inspect(): void {
    this.pairingError = '';
    this.alert = '';
    const result = readPairing(this.pairingText);
    if (!result.ok || !result.offer) {
      this.preview = undefined;
      this.pairingError = result.error;
      return;
    }
    this.preview = result.offer;
    this.relayCopy = result.relayUnsupported ?
      'A relay route is present but deferred; this offer will use direct LAN only.' : '';
  }

  private async connect(): Promise<void> {
    if (!this.preview) {
      return;
    }
    this.alert = '';
    try {
      await this.connector.connect(this.preview, (event: LinkNotice) => this.notice(event));
      this.page = 'shelf';
    } catch (failure) {
      this.notice(new LinkNotice('failure', (failure as Error).message));
    }
  }

  private current(): WorkbenchItem | undefined {
    return this.items.find(item => item.id === this.chosen);
  }

  private async refresh(): Promise<void> {
    try {
      this.items = await this.connector.loadWorkbench();
      this.chosen = this.items.length > 0 ? this.items[0].id : '';
    } catch (failure) {
      this.alert = (failure as Error).message;
    }
  }

  @Builder
  private header(title: string, back: string) {
    Row({ space: 12 }) {
      if (back.length > 0) {
        Button('‹').width(40).height(40).fontSize(28).padding(0).borderRadius(20)
          .backgroundColor($r('app.color.paper')).fontColor($r('app.color.ink'))
          .onClick(() => this.page = back)
      }
      Column({ space: 3 }) {
        Text('ORCAHARMONY').fontSize(11).fontWeight(FontWeight.Bold).letterSpacing(1.5)
          .fontColor($r('app.color.coral'))
        Text(title).fontSize(23).fontWeight(FontWeight.Bold).fontColor($r('app.color.ink'))
      }.layoutWeight(1).alignItems(HorizontalAlign.Start)
      Text(this.connection === 'online' ? 'LINKED' : this.connection === 'error' ? 'ATTENTION' :
        this.connection === 'idle' ? '' : 'WORKING').fontSize(10).fontWeight(FontWeight.Bold)
        .fontColor(this.connection === 'online' ? $r('app.color.weed') : $r('app.color.coral'))
    }.width('100%').padding({ left: 22, right: 22, top: 18, bottom: 12 })
  }

  @Builder
  private alertBox() {
    if (this.alert.length > 0) {
      Row({ space: 10 }) {
        Text('!').fontSize(18).fontWeight(FontWeight.Bold).fontColor($r('app.color.coral'))
        Text(this.alert).fontSize(13).lineHeight(19).fontColor($r('app.color.ink')).layoutWeight(1)
        Button('Dismiss').height(32).fontSize(12).backgroundColor(Color.Transparent)
          .fontColor($r('app.color.coral')).onClick(() => this.alert = '')
      }.width('100%').padding(13).borderRadius(14).backgroundColor($r('app.color.paper'))
        .margin({ left: 22, right: 22 })
    }
  }

  @Builder
  private home() {
    Scroll() {
      Column({ space: 22 }) {
        this.header('A calmer way back to your desk', '')
        Column({ space: 10 }) {
          Text('Pick up the work that is already moving.').fontSize(35).fontWeight(FontWeight.Bold)
            .lineHeight(41).fontColor($r('app.color.ink'))
          Text('A direct, encrypted view of workspaces on your Orca desktop. Work stays on the computer you already trust.')
            .fontSize(15).lineHeight(23).fontColor($r('app.color.muted'))
        }.width('100%').padding({ left: 22, right: 22, top: 8 }).alignItems(HorizontalAlign.Start)
        Column({ space: 16 }) {
          Row({ space: 14 }) {
            Text('01').fontSize(13).fontWeight(FontWeight.Bold).fontColor($r('app.color.coral'))
            Column({ space: 3 }) {
              Text('Open mobile pairing on the desktop').fontSize(16).fontWeight(FontWeight.Medium)
              Text('Create a fresh code for this device.').fontSize(12).fontColor($r('app.color.muted'))
            }.alignItems(HorizontalAlign.Start)
          }
          Divider().color($r('app.color.line'))
          Row({ space: 14 }) {
            Text('02').fontSize(13).fontWeight(FontWeight.Bold).fontColor($r('app.color.coral'))
            Column({ space: 3 }) {
              Text('Bring the code into this app').fontSize(16).fontWeight(FontWeight.Medium)
              Text('Verify the desktop first, then read its workbench.').fontSize(12)
                .fontColor($r('app.color.muted'))
            }.alignItems(HorizontalAlign.Start)
          }
        }.width('100%').padding(17).backgroundColor($r('app.color.paper')).borderRadius(20)
          .margin({ left: 22, right: 22 })
        Button('Connect a desktop').height(50).width('100%').borderRadius(15).fontSize(15)
          .backgroundColor($r('app.color.coral')).fontColor(Color.White).margin({ left: 22, right: 22 })
          .onClick(() => this.page = 'pair').stateStyles({ pressed: { .opacity(0.75) } })
        Button('This first release').height(44).width('100%').fontSize(14)
          .backgroundColor(Color.Transparent).fontColor($r('app.color.ink'))
          .margin({ left: 22, right: 22 }).onClick(() => this.page = 'about')
        Row({ space: 12 }) {
          Image($r('app.media.app_icon')).width(52).height(52).objectFit(ImageFit.Contain)
          Column({ space: 2 }) {
            Text('Direct LAN first').fontSize(14).fontWeight(FontWeight.Medium)
            Text('Relay and chat remain clearly deferred.').fontSize(11).fontColor($r('app.color.muted'))
          }.alignItems(HorizontalAlign.Start)
        }.width('100%').padding(16).backgroundColor($r('app.color.paper')).borderRadius(16)
          .margin({ left: 22, right: 22, bottom: 26 })
      }.width('100%')
    }.width('100%').height('100%').backgroundColor($r('app.color.canvas'))
  }

  @Builder
  private pair() {
    Scroll() {
      Column({ space: 18 }) {
        this.header('Bring a desktop into reach', 'home')
        this.alertBox()
        Column({ space: 10 }) {
          Text('Paste a pairing code').fontSize(15).fontWeight(FontWeight.Medium)
          TextArea({ placeholder: 'orca://pair?... or the short code', text: this.pairingText })
            .height(130).fontSize(13).padding(13).borderRadius(16).backgroundColor($r('app.color.paper'))
            .onChange(value => this.pairingText = value)
          if (this.pairingError.length > 0) {
            Text(this.pairingError).fontSize(13).lineHeight(19).fontColor($r('app.color.coral'))
          }
          Button('Inspect this desktop').height(48).width('100%').borderRadius(14).fontSize(14)
            .backgroundColor(this.pairingText.trim().length > 0 ? $r('app.color.ink') : $r('app.color.line'))
            .fontColor(Color.White).onClick(() => this.inspect())
        }.width('100%').padding(16).backgroundColor($r('app.color.paper')).borderRadius(20)
          .margin({ left: 22, right: 22 })
        if (this.preview) {
          Column({ space: 12 }) {
            Text('READY TO VERIFY').fontSize(10).fontWeight(FontWeight.Bold).letterSpacing(1.2)
              .fontColor($r('app.color.coral'))
            Text(displayEndpoint(this.preview.endpoint)).fontSize(23).fontWeight(FontWeight.Bold)
              .fontColor($r('app.color.ink'))
            Text('The pairing token is held only in memory for this candidate. Secure credential storage is deferred.')
              .fontSize(12).lineHeight(18).fontColor($r('app.color.muted'))
            if (this.relayCopy.length > 0) {
              Text(this.relayCopy).fontSize(12).lineHeight(18).fontColor($r('app.color.coral'))
            }
            Button(this.connection === 'opening' || this.connection === 'handshaking' ||
              this.connection === 'authenticating' ? 'Connecting…' : 'Connect over LAN')
              .height(48).width('100%').borderRadius(14).fontSize(14)
              .backgroundColor($r('app.color.coral')).fontColor(Color.White).onClick(() => this.connect())
            Text(this.connectionCopy).fontSize(12).lineHeight(18).fontColor($r('app.color.muted'))
          }.width('100%').alignItems(HorizontalAlign.Start).padding(18).backgroundColor($r('app.color.paper'))
            .borderRadius(20).margin({ left: 22, right: 22 })
        }
        Text('Camera pairing, Relay, and remembered credentials are not available yet.')
          .fontSize(12).lineHeight(19).fontColor($r('app.color.muted')).margin({ left: 22, right: 22, bottom: 24 })
      }.width('100%')
    }.width('100%').height('100%').backgroundColor($r('app.color.canvas'))
  }

  @Builder
  private shelf() {
    Scroll() {
      Column({ space: 16 }) {
        this.header('Your workbench', 'home')
        this.alertBox()
        if (this.connection === 'online' && this.items.length === 0) {
          Column({ space: 10 }) {
            Text('No active workspaces.').fontSize(24).fontWeight(FontWeight.Bold)
            Text('The desktop answered correctly, but its catalogue was empty. Nothing is being fabricated here.')
              .fontSize(14).lineHeight(21).fontColor($r('app.color.muted'))
            Button('Refresh catalogue').height(44).borderRadius(13).backgroundColor(Color.Transparent)
              .fontColor($r('app.color.ink')).border({ width: 1, color: $r('app.color.line') })
              .onClick(() => this.refresh())
          }.width('100%').padding(20).backgroundColor($r('app.color.paper')).borderRadius(20)
            .margin({ left: 22, right: 22 }).alignItems(HorizontalAlign.Start)
        }
        if (this.items.length > 0) {
          Row() {
            Text(this.items.length + ' workspaces').fontSize(13).fontColor($r('app.color.muted'))
            Blank()
            Text('LIVE CATALOGUE').fontSize(10).fontWeight(FontWeight.Bold).letterSpacing(1)
              .fontColor($r('app.color.weed'))
          }.width('100%').padding({ left: 22, right: 22 })
          ForEach(this.items, (item: WorkbenchItem) => {
            Row({ space: 14 }) {
              Column().width(5).height(44).borderRadius(3)
                .backgroundColor(item.tone === 'unread' ? $r('app.color.coral') : $r('app.color.weed'))
              Column({ space: 4 }) {
                Text(item.title).fontSize(17).fontWeight(FontWeight.Medium).fontColor($r('app.color.ink'))
                Text(item.repo + ' · ' + item.branch).fontSize(12).fontColor($r('app.color.muted'))
              }.alignItems(HorizontalAlign.Start).layoutWeight(1)
              Text('→').fontSize(22).fontColor($r('app.color.coral'))
            }.width('calc(100% - 44vp)').padding(16).backgroundColor($r('app.color.paper')).borderRadius(16)
              .margin({ left: 22, right: 22 }).onClick(() => {
                this.chosen = item.id;
                this.page = 'workspace';
              })
          }, (item: WorkbenchItem) => item.id)
        }
        Text('Chat, terminal, files, browser, and notifications are outside this candidate.')
          .fontSize(12).lineHeight(18).fontColor($r('app.color.muted'))
          .margin({ left: 22, right: 22, bottom: 24 })
      }.width('100%')
    }.width('100%').height('100%').backgroundColor($r('app.color.canvas'))
  }

  @Builder
  private workspace() {
    Scroll() {
      Column({ space: 18 }) {
        this.header('Workspace', 'shelf')
        if (this.current()) {
          Column({ space: 8 }) {
            Text(this.current()!.title).fontSize(30).fontWeight(FontWeight.Bold).fontColor($r('app.color.ink'))
            Text(this.current()!.repo + ' / ' + this.current()!.branch).fontSize(13)
              .fontColor($r('app.color.muted'))
            Text('LAN · CATALOGUE ONLY').fontSize(10).fontWeight(FontWeight.Bold).letterSpacing(1)
              .fontColor($r('app.color.weed')).margin({ top: 4 })
          }.width('100%').padding(20).backgroundColor($r('app.color.paper')).borderRadius(20)
            .margin({ left: 22, right: 22 }).alignItems(HorizontalAlign.Start)
          Column({ space: 9 }) {
            Text('Verified desktop context').fontSize(14).fontWeight(FontWeight.Medium)
            Text('This worktree came from an authenticated catalogue read. Conversation controls are not attached until their own implementation is verified.')
              .fontSize(13).lineHeight(20).fontColor($r('app.color.muted'))
          }.width('100%').padding(18).backgroundColor($r('app.color.paper')).borderRadius(18)
            .margin({ left: 22, right: 22 }).alignItems(HorizontalAlign.Start)
        }
        Text('No fabricated messages, activity, or terminal output appear here.')
          .fontSize(12).fontColor($r('app.color.muted')).margin({ left: 22, right: 22, bottom: 24 })
      }.width('100%')
    }.width('100%').height('100%').backgroundColor($r('app.color.canvas'))
  }

  @Builder
  private about() {
    Scroll() {
      Column({ space: 18 }) {
        this.header('About this candidate', 'home')
        Column({ space: 8 }) {
          Text('New client. Clean root.').fontSize(28).fontWeight(FontWeight.Bold)
          Text('OrcaHarmony shares protocol facts with Orca, not another client’s UI or source structure.')
            .fontSize(14).lineHeight(22).fontColor($r('app.color.muted'))
        }.width('100%').padding(20).backgroundColor($r('app.color.paper')).borderRadius(20)
          .margin({ left: 22, right: 22 }).alignItems(HorizontalAlign.Start)
        Column({ space: 12 }) {
          Text('AVAILABLE').fontSize(10).fontWeight(FontWeight.Bold).letterSpacing(1)
            .fontColor($r('app.color.weed'))
          Text('Paste-code validation · direct LAN · E2EE v2 · authenticated status · workspace catalogue')
            .fontSize(13).lineHeight(20)
          Divider().color($r('app.color.line'))
          Text('DEFERRED').fontSize(10).fontWeight(FontWeight.Bold).letterSpacing(1)
            .fontColor($r('app.color.coral'))
          Text('Camera scan · Relay · secure credential storage · chat · terminal · files · browser · notifications')
            .fontSize(13).lineHeight(20)
        }.width('100%').padding(18).backgroundColor($r('app.color.paper')).borderRadius(18)
          .margin({ left: 22, right: 22 }).alignItems(HorizontalAlign.Start)
        Text('app.orcaharmony.mobile · licence and publication decision pending')
          .fontSize(11).fontColor($r('app.color.muted')).margin({ left: 22, right: 22, bottom: 24 })
      }.width('100%')
    }.width('100%').height('100%').backgroundColor($r('app.color.canvas'))
  }

  build() {
    Stack() {
      if (this.page === 'home') {
        this.home()
      } else if (this.page === 'pair') {
        this.pair()
      } else if (this.page === 'shelf') {
        this.shelf()
      } else if (this.page === 'workspace') {
        this.workspace()
      } else {
        this.about()
      }
    }.width('100%').height('100%').padding({ bottom: 18 })
      .expandSafeArea([SafeAreaType.SYSTEM], [SafeAreaEdge.BOTTOM])
  }
}
