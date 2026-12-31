import SafariServices
import UIKit
import WebKit

// A tela do app: a página do Meu Liso, com o que o navegador comum não faz no iPhone:
// lembretes do próprio iPhone, compartilhar e salvar arquivos, links externos fora do app e uma tela sem internet.
final class Navegador: UIViewController {
    static weak var atual: Navegador?
    static var telaAoAbrir = ""
    #if DEBUG
    static var entrouNoTeste = false
    private func n_entrar(_ js: String, _ args: [String: Any]) {
        web.callAsyncJavaScript(js, arguments: args, in: nil, in: .page) { r in NSLog("MEULISO entrar: %@", String(describing: r)) }
    }
    #endif

    private(set) var web: WKWebView!
    private let abertura = UIImageView(image: UIImage(named: "Logo"))
    private var semInternetTela: UIViewController?
    private var baixados: [ObjectIdentifier: URL] = [:]
    private var pronto = false

    override var preferredStatusBarStyle: UIStatusBarStyle { .default }

    override func viewDidLoad() {
        super.viewDidLoad()
        Navegador.atual = self
        view.backgroundColor = UIColor(named: "Fundo")

        let c = WKWebViewConfiguration()
        let versao = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "1"
        c.applicationNameForUserAgent = "MeuLisoiOS/\(versao)" // a página reconhece o app do iPhone (src/lib/assinatura.ts)
        c.allowsInlineMediaPlayback = true
        c.limitsNavigationsToAppBoundDomains = Endereco.vinculado // liga o service worker: a página abre sem internet
        c.userContentController.addScriptMessageHandler(Ponte(), contentWorld: .page, name: "meuLiso")
        web = WKWebView(frame: .zero, configuration: c)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.isOpaque = false
        web.backgroundColor = UIColor(named: "Fundo")
        web.scrollView.contentInsetAdjustmentBehavior = .never // a página já respeita o recorte da tela
        web.scrollView.keyboardDismissMode = .interactive
        web.allowsLinkPreview = false
        web.allowsBackForwardNavigationGestures = false
        web.alpha = 0
        #if DEBUG
        web.isInspectable = true
        #endif

        abertura.contentMode = .scaleAspectFit
        for v in [abertura, web!] as [UIView] { v.translatesAutoresizingMaskIntoConstraints = false; view.addSubview(v) }
        NSLayoutConstraint.activate([
            web.topAnchor.constraint(equalTo: view.topAnchor), web.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            web.leadingAnchor.constraint(equalTo: view.leadingAnchor), web.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            abertura.centerXAnchor.constraint(equalTo: view.centerXAnchor), abertura.centerYAnchor.constraint(equalTo: view.centerYAnchor),
            abertura.widthAnchor.constraint(equalToConstant: 70), abertura.heightAnchor.constraint(equalToConstant: 200),
        ])
        carrega()
    }

    func carrega() {
        let rota = Navegador.rotaValida(Navegador.telaAoAbrir)
        Navegador.telaAoAbrir = ""
        var destino = Endereco.tela(rota)
        #if DEBUG
        // telas para a loja e testes no simulador: abre direto numa tela pedida
        let amb = ProcessInfo.processInfo.environment
        if rota == nil, let t = amb["MEULISO_TELA"], let r = Navegador.rotaValida(t) { destino = Endereco.tela(r) }
        #endif
        web.load(URLRequest(url: destino, timeoutInterval: 20))
    }

    /// Só rotas do próprio app: "/cuidados/H", "/diario"...
    static func rotaValida(_ t: String) -> String? {
        t.range(of: "^/[A-Za-z0-9/_-]{0,80}$", options: .regularExpression) == nil ? nil : t
    }
    func abreTela(_ rota: String) {
        guard let r = Navegador.rotaValida(rota) else { return }
        if pronto, semInternetTela == nil {
            web.callAsyncJavaScript("location.hash = '#' + rota", arguments: ["rota": r], in: nil, in: .page)
        } else {
            Navegador.telaAoAbrir = r
            if semInternetTela != nil { carrega() }
        }
    }
    func voltouAoApp() { if semInternetTela != nil { carrega() } }

    /// Links de fora (Instagram, WhatsApp, loja de produtos, artigos das fontes): abrem fora do app.
    func abreFora(_ url: URL) {
        guard ["https", "http", "mailto", "tel", "sms", "whatsapp", "instagram"].contains(url.scheme?.lowercased() ?? "") else { return }
        UIApplication.shared.open(url)
    }
    /// Termos e privacidade abertos em nova janela pela página: por cima, com botão de fechar.
    private func abrePorCima(_ url: URL) {
        var c = URLComponents(url: url, resolvingAgainstBaseURL: false)
        let itens = (c?.queryItems ?? []).filter { $0.name != "app" } + [URLQueryItem(name: "app", value: "ios")]
        c?.queryItems = itens
        let s = SFSafariViewController(url: c?.url ?? url)
        s.preferredControlTintColor = UIColor(red: 0.459, green: 0.4, blue: 0.325, alpha: 1)
        (presentedViewController ?? self).present(s, animated: true)
    }

    // ---------- sem internet ----------
    fileprivate func mostraSemInternet() {
        guard semInternetTela == nil else { return }
        let tela = SemInternet.tela { [weak self] in self?.carrega() }
        addChild(tela); tela.view.frame = view.bounds; tela.view.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(tela.view); tela.didMove(toParent: self); semInternetTela = tela
    }
    fileprivate func tiraSemInternet() {
        semInternetTela?.willMove(toParent: nil); semInternetTela?.view.removeFromSuperview(); semInternetTela?.removeFromParent(); semInternetTela = nil
    }

    // ---------- compartilhar ----------
    func compartilha(_ itens: [Any], apagarDepois pasta: URL? = nil) async -> Bool {
        await withCheckedContinuation { (k: CheckedContinuation<Bool, Never>) in
            let a = UIActivityViewController(activityItems: itens, applicationActivities: nil)
            a.popoverPresentationController?.sourceView = view
            a.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.maxY - 40, width: 1, height: 1)
            a.completionWithItemsHandler = { _, feito, _, _ in
                if let pasta { try? FileManager.default.removeItem(at: pasta) }
                k.resume(returning: feito)
            }
            (presentedViewController ?? self).present(a, animated: true)
        }
    }
}

extension Navegador: WKNavigationDelegate {
    func webView(_ w: WKWebView, decidePolicyFor acao: WKNavigationAction) async -> WKNavigationActionPolicy {
        if acao.shouldPerformDownload { return .download }
        guard let url = acao.request.url else { return .cancel }
        if ["about", "blob", "data"].contains(url.scheme ?? "") { return .allow }
        if acao.targetFrame?.isMainFrame == false { return Endereco.eNosso(url) ? .allow : .cancel }
        if Endereco.eNosso(url) { return .allow }
        abreFora(url)
        return .cancel
    }
    func webView(_ w: WKWebView, decidePolicyFor r: WKNavigationResponse) async -> WKNavigationResponsePolicy {
        let h = r.response as? HTTPURLResponse
        if h?.value(forHTTPHeaderField: "Content-Disposition")?.lowercased().hasPrefix("attachment") == true { return .download }
        // servidor reiniciando: mostra a tela sem internet (com os próximos cuidados) em vez de um erro cru
        if r.isForMainFrame, let s = h?.statusCode, s >= 502, s <= 504 { mostraSemInternet(); return .cancel }
        return r.canShowMIMEType ? .allow : .download
    }
    func webView(_ w: WKWebView, navigationAction: WKNavigationAction, didBecome d: WKDownload) { d.delegate = self }
    func webView(_ w: WKWebView, navigationResponse: WKNavigationResponse, didBecome d: WKDownload) { d.delegate = self }
    func webView(_ w: WKWebView, didFinish n: WKNavigation!) {
        pronto = true
        tiraSemInternet()
        UIView.animate(withDuration: 0.35) { self.web.alpha = 1; self.abertura.alpha = 0 }
        #if DEBUG
        // conta descartável do teste: entra pela própria página e recarrega (nunca na compilação da loja)
        if !Navegador.entrouNoTeste, let l = ProcessInfo.processInfo.environment["MEULISO_LOGIN"], let p = l.firstIndex(of: ":") {
            Navegador.entrouNoTeste = true
            let js = "const r = await fetch('/api/entrar', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({email, senha})}); location.reload(); return r.status"
            n_entrar(js, ["email": String(l[..<p]), "senha": String(l[l.index(after: p)...])])
            return
        }
        // conferência no simulador: roda um passo na página sozinho
        if let js = ProcessInfo.processInfo.environment["MEULISO_JS"] {
            DispatchQueue.main.asyncAfter(deadline: .now() + 5) { self.web.evaluateJavaScript(js) { _, e in if let e { NSLog("MEULISO js: %@", e.localizedDescription) } } }
        }
        #endif
    }
    func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) {
        let erro = e as NSError
        if erro.domain == NSURLErrorDomain, erro.code != NSURLErrorCancelled { mostraSemInternet() }
    }
    // o iPhone fechou a página para liberar memória: abre de novo
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { pronto = false; w.reload() }
}

extension Navegador: WKUIDelegate {
    func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for acao: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        guard let url = acao.request.url, !url.absoluteString.isEmpty, url.scheme != "about" else { return nil }
        if Endereco.eNosso(url) { abrePorCima(url) } else { abreFora(url) }
        return nil
    }
    // câmera da página (foto da Evolução, teste da mecha): o iPhone pergunta uma vez
    func webView(_ w: WKWebView, decideMediaCapturePermissionsFor o: WKSecurityOrigin, initiatedBy f: WKFrameInfo, type: WKMediaCaptureType) async -> WKPermissionDecision {
        o.host == Endereco.base.host && type == .camera ? .prompt : .deny
    }
    private func pergunta(_ texto: String, cancela: Bool, _ fim: @escaping (Bool) -> Void) {
        let a = UIAlertController(title: nil, message: texto, preferredStyle: .alert)
        if cancela { a.addAction(UIAlertAction(title: "Cancelar", style: .cancel) { _ in fim(false) }) }
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in fim(true) })
        (presentedViewController ?? self).present(a, animated: true)
    }
    func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler fim: @escaping () -> Void) { pergunta(m, cancela: false) { _ in fim() } }
    func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler fim: @escaping (Bool) -> Void) { pergunta(m, cancela: true, fim) }
}

// arquivo baixado pela página (cópia dos dados, imagem do resultado): abre o compartilhar do iPhone
extension Navegador: WKDownloadDelegate {
    func download(_ d: WKDownload, decideDestinationUsing r: URLResponse, suggestedFilename nome: String) async -> URL? {
        let pasta = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try? FileManager.default.createDirectory(at: pasta, withIntermediateDirectories: true)
        let limpo = nome.replacingOccurrences(of: "/", with: "-")
        let u = pasta.appendingPathComponent(limpo.isEmpty ? "meu-liso" : limpo)
        baixados[ObjectIdentifier(d)] = u
        return u
    }
    func downloadDidFinish(_ d: WKDownload) {
        guard let u = baixados.removeValue(forKey: ObjectIdentifier(d)) else { return }
        Task { _ = await compartilha([u], apagarDepois: u.deletingLastPathComponent()) }
    }
    func download(_ d: WKDownload, didFailWithError e: Error, resumeData: Data?) {
        baixados.removeValue(forKey: ObjectIdentifier(d))
        pergunta("Não foi possível baixar o arquivo. Tente de novo.", cancela: false) { _ in }
    }
}
