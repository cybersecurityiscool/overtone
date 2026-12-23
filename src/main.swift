import Cocoa
import WebKit
#if MIDI
import CoreMIDI
#endif

extension NSTouchBarItem.Identifier {
    static let otStart = NSTouchBarItem.Identifier("overtone.start")
    static let otPlay = NSTouchBarItem.Identifier("overtone.play")
    static let otRecord = NSTouchBarItem.Identifier("overtone.record")
    static let otCycle = NSTouchBarItem.Identifier("overtone.cycle")
    static let otMetro = NSTouchBarItem.Identifier("overtone.metro")
    static let otUndo = NSTouchBarItem.Identifier("overtone.undo")
    static let otView = NSTouchBarItem.Identifier("overtone.view")
    static let otVolume = NSTouchBarItem.Identifier("overtone.volume")
}

final class AppDelegate: NSObject, NSApplicationDelegate, NSWindowDelegate, NSTouchBarDelegate,
                         WKUIDelegate, WKNavigationDelegate, WKScriptMessageHandler {
    var window: NSWindow!
    var web: WKWebView!
    var buttons: [String: NSButton] = [:]
    var volume: NSSlider?
    var timer: Timer?
    var view = "studio"
    #if MIDI
    var midiClient = MIDIClientRef()
    var midiPort = MIDIPortRef()
    var midiSeen = Set<MIDIEndpointRef>()
    #endif

    func applicationDidFinishLaunching(_ note: Notification) {
        buildMenu()
        let config = WKWebViewConfiguration()
        config.mediaTypesRequiringUserActionForPlayback = []
        config.userContentController.add(self, name: "ot")
        let frame = NSRect(x: 0, y: 0, width: 1440, height: 880)
        web = WKWebView(frame: frame, configuration: config)
        web.uiDelegate = self
        web.navigationDelegate = self
        web.autoresizingMask = [.width, .height]
        window = NSWindow(contentRect: frame,
                          styleMask: [.titled, .closable, .miniaturizable, .resizable],
                          backing: .buffered, defer: false)
        window.title = "Overtone"
        window.appearance = NSAppearance(named: .darkAqua)
        window.titlebarAppearsTransparent = true
        window.backgroundColor = NSColor(srgbRed: 0.102, green: 0.141, blue: 0.161, alpha: 1)
        window.minSize = NSSize(width: 1120, height: 680)
        window.isReleasedWhenClosed = false
        window.delegate = self
        window.collectionBehavior = [.fullScreenPrimary]
        window.contentView = web
        window.center()
        window.setFrameAutosaveName("OvertoneMain")
        window.touchBar = makeBar()
        loadPage()
        window.makeKeyAndOrderFront(nil)
        window.makeFirstResponder(web)
        NSApp.activate(ignoringOtherApps: true)
        timer = Timer.scheduledTimer(timeInterval: 0.4, target: self, selector: #selector(refreshBar), userInfo: nil, repeats: true)
        #if MIDI
        startMIDI()
        #endif
    }

    func loadPage() {
        guard let url = Bundle.main.url(forResource: "overtone", withExtension: "html"),
              let html = try? String(contentsOf: url, encoding: .utf8) else { return }
        web.loadHTMLString(html, baseURL: URL(string: "https://overtone.localhost/"))
    }

    func js(_ code: String) { web.evaluateJavaScript(code, completionHandler: nil) }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { return true }
    func applicationShouldTerminate(_ sender: NSApplication) -> NSApplication.TerminateReply {
        js("saveNow();0")
        perform(#selector(finishQuit), with: nil, afterDelay: 0.6, inModes: [.common, .modalPanel])
        return .terminateLater
    }
    @objc func finishQuit() { NSApp.reply(toApplicationShouldTerminate: true) }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { loadPage() }

    // Files chosen with an Upload or Open button
    @objc(webView:runOpenPanelWithParameters:initiatedByFrame:completionHandler:)
    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        let panel = NSOpenPanel()
        panel.allowsMultipleSelection = parameters.allowsMultipleSelection
        panel.canChooseDirectories = false
        panel.beginSheetModal(for: window) { reply in
            completionHandler(reply == .OK ? panel.urls : nil)
        }
    }

    // Microphone. macOS still shows its own permission question the first time.
    @objc(webView:requestMediaCapturePermissionForOrigin:initiatedByFrame:type:decisionHandler:)
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin,
                 initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType,
                 decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        decisionHandler(type == .microphone ? .grant : .deny)
    }

    // Files saved from the app
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any], body["t"] as? String == "save",
              let name = body["name"] as? String, let text = body["b64"] as? String,
              let data = Data(base64Encoded: text) else { return }
        let panel = NSSavePanel()
        panel.nameFieldStringValue = name
        panel.canCreateDirectories = true
        panel.beginSheetModal(for: window) { [weak self] reply in
            guard reply == .OK, let url = panel.url else { self?.js("otToast('Not saved')"); return }
            do { try data.write(to: url); self?.js("otToast('Saved')") }
            catch { self?.js("otToast('Could not save there. Try another folder')") }
        }
    }

    // Menus
    @objc func runCommand(_ sender: NSMenuItem) {
        if let c = sender.representedObject as? String { js("otCmd('\(c)')") }
    }
    func buildMenu() {
        let main = NSMenu()
        func menu(_ title: String) -> NSMenu {
            let item = NSMenuItem(); let m = NSMenu(title: title)
            item.submenu = m; main.addItem(item); return m
        }
        func cmd(_ m: NSMenu, _ title: String, _ c: String, _ key: String = "", _ mods: NSEvent.ModifierFlags = [.command]) {
            let i = NSMenuItem(title: title, action: #selector(runCommand(_:)), keyEquivalent: key)
            i.keyEquivalentModifierMask = mods; i.target = self; i.representedObject = c; m.addItem(i)
        }
        let a = menu("Overtone")
        a.addItem(withTitle: "About Overtone", action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
        a.addItem(.separator())
        a.addItem(withTitle: "Hide Overtone", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
        a.addItem(withTitle: "Quit Overtone", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        let f = menu("File")
        cmd(f, "New Project", "new", "n"); cmd(f, "Open Project…", "open", "o"); cmd(f, "Save Project…", "save", "s")
        f.addItem(.separator())
        cmd(f, "Import Audio or MIDI…", "import", "i"); cmd(f, "Export…", "export", "b")
        let e = menu("Edit")
        cmd(e, "Undo", "undo", "z"); cmd(e, "Redo", "redo", "z", [.command, .shift])
        e.addItem(.separator())
        e.addItem(withTitle: "Cut", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
        e.addItem(withTitle: "Copy", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
        e.addItem(withTitle: "Paste", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        e.addItem(withTitle: "Select All", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        let r = menu("Region")
        cmd(r, "Duplicate", "duplicate", "d"); cmd(r, "Split at Playhead", "split", "t"); cmd(r, "Join", "join", "j"); cmd(r, "Loop", "loop")
        let t = menu("Transport")
        cmd(t, "Play or Stop", "play"); cmd(t, "Record", "record"); cmd(t, "Go to Start", "start")
        cmd(t, "Cycle", "cycle"); cmd(t, "Metronome", "metro")
        let v = menu("View")
        cmd(v, "Studio", "studio", "1"); cmd(v, "Tracker", "tracker", "2"); v.addItem(.separator())
        cmd(v, "Mixer", "mixer"); cmd(v, "Loops", "loops"); cmd(v, "Automation", "automation"); cmd(v, "Musical Typing", "keyboard", "k")
        v.addItem(.separator())
        let full = NSMenuItem(title: "Enter Full Screen", action: #selector(NSWindow.toggleFullScreen(_:)), keyEquivalent: "f")
        full.keyEquivalentModifierMask = [.command, .control]; v.addItem(full)
        let w = menu("Window")
        w.addItem(withTitle: "Minimize", action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m")
        w.addItem(withTitle: "Zoom", action: #selector(NSWindow.performZoom(_:)), keyEquivalent: "")
        let h = menu("Help")
        cmd(h, "Keyboard Shortcuts", "help")
        NSApp.mainMenu = main; NSApp.windowsMenu = w; NSApp.helpMenu = h
    }

    // Touch Bar: appears only on Macs that have one
    func makeBar() -> NSTouchBar {
        let bar = NSTouchBar()
        bar.delegate = self
        bar.defaultItemIdentifiers = [.otStart, .otPlay, .otRecord, .otCycle, .otMetro, .otUndo, .otView, .otVolume]
        return bar
    }
    func touchBar(_ touchBar: NSTouchBar, makeItemForIdentifier id: NSTouchBarItem.Identifier) -> NSTouchBarItem? {
        func button(_ key: String, _ symbol: String, _ label: String) -> NSTouchBarItem {
            let item = NSCustomTouchBarItem(identifier: id)
            let b = NSButton(title: label, target: self, action: #selector(barPressed(_:)))
            if let img = NSImage(systemSymbolName: symbol, accessibilityDescription: label) { b.image = img; b.imagePosition = .imageOnly }
            b.identifier = NSUserInterfaceItemIdentifier(key)
            buttons[key] = b; item.view = b; item.customizationLabel = label
            return item
        }
        switch id {
        case .otStart: return button("start", "backward.end.fill", "Start")
        case .otPlay: return button("play", "play.fill", "Play")
        case .otRecord: return button("record", "record.circle", "Record")
        case .otCycle: return button("cycle", "repeat", "Cycle")
        case .otMetro: return button("metro", "metronome", "Click")
        case .otUndo: return button("undo", "arrow.uturn.backward", "Undo")
        case .otView: return button("view", "square.grid.3x3", "Tracker")
        case .otVolume:
            let item = NSSliderTouchBarItem(identifier: id)
            item.label = "Volume"
            item.slider.minValue = -40; item.slider.maxValue = 6; item.slider.doubleValue = 0
            item.target = self; item.action = #selector(volumeMoved(_:))
            volume = item.slider
            return item
        default: return nil
        }
    }
    @objc func barPressed(_ sender: NSButton) {
        guard let key = sender.identifier?.rawValue else { return }
        js("otCmd('\(key == "view" ? (view == "studio" ? "tracker" : "studio") : key)')")
        refreshBar()
    }
    @objc func volumeMoved(_ sender: NSSliderTouchBarItem) {
        let v = sender.slider.doubleValue
        js("otCmd('master', \(v <= -39.5 ? -60 : v))")
    }
    @objc func refreshBar() {
        guard !buttons.isEmpty else { return }
        web.evaluateJavaScript("window.otState?otState():'{}'") { [weak self] result, _ in
            guard let self = self, let s = result as? String, let d = s.data(using: .utf8),
                  let o = (try? JSONSerialization.jsonObject(with: d)) as? [String: Any] else { return }
            func on(_ k: String) -> Bool { return o[k] as? Bool ?? false }
            self.view = o["view"] as? String ?? "studio"
            self.buttons["play"]?.bezelColor = on("play") ? .systemGreen : nil
            self.buttons["play"]?.image = NSImage(systemSymbolName: on("play") ? "stop.fill" : "play.fill", accessibilityDescription: "Play or stop")
            self.buttons["record"]?.bezelColor = on("rec") ? .systemRed : nil
            self.buttons["cycle"]?.bezelColor = on("cycle") ? .systemYellow : nil
            self.buttons["metro"]?.bezelColor = on("metro") ? .systemPurple : nil
            if let v = o["vol"] as? Double, let slider = self.volume, abs(slider.doubleValue - max(v, -40)) > 0.6 { slider.doubleValue = max(v, -40) }
        }
    }

    #if MIDI
    // USB and Bluetooth MIDI keyboards
    func startMIDI() {
        MIDIClientCreateWithBlock("Overtone" as CFString, &midiClient) { [weak self] _ in
            DispatchQueue.main.async { self?.connectMIDI() }
        }
        MIDIInputPortCreateWithBlock(midiClient, "Input" as CFString, &midiPort) { [weak self] list, _ in
            var events: [(UInt8, UInt8, UInt8)] = []
            for packet in list.unsafeSequence() {
                let n = min(Int(packet.pointee.length), 256)
                let bytes: [UInt8] = withUnsafeBytes(of: packet.pointee.data) { Array($0.prefix(n)) }
                var i = 0
                while i < bytes.count {
                    let s = bytes[i]
                    if s < 0x80 || s >= 0xF0 { i += 1; continue }
                    let size = (s >> 4 == 0xC || s >> 4 == 0xD) ? 2 : 3
                    if i + size > bytes.count { break }
                    if s >> 4 == 8 || s >> 4 == 9 { events.append((s, bytes[i + 1], bytes[i + 2])) }
                    i += size
                }
            }
            if events.isEmpty { return }
            let code = events.map { "otMidi(\($0.0),\($0.1),\($0.2))" }.joined(separator: ";")
            DispatchQueue.main.async { self?.js(code) }
        }
        connectMIDI()
    }
    func connectMIDI() {
        var now = Set<MIDIEndpointRef>()
        for i in 0..<MIDIGetNumberOfSources() {
            let source = MIDIGetSource(i)
            now.insert(source)
            if !midiSeen.contains(source) { MIDIPortConnectSource(midiPort, source, nil) }
        }
        midiSeen = now
    }
    #endif
}

@main
enum OvertoneMain {
    @MainActor static var delegate: AppDelegate?
    @MainActor static func main() {
        let app = NSApplication.shared
        let d = AppDelegate()
        delegate = d
        app.delegate = d
        app.setActivationPolicy(.regular)
        app.run()
    }
}
