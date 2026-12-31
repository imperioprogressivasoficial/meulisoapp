import UIKit
import UserNotifications

// Endereço do Meu Liso. Só na compilação de teste dá para apontar para outro servidor (ver .github/workflows/iphone.yml).
enum Endereco {
    static let base: URL = {
        #if DEBUG
        if let t = ProcessInfo.processInfo.environment["MEULISO_URL"], let u = URL(string: t) { return u }
        #endif
        return URL(string: "https://meuliso.n8nimperio.tech")!
    }()
    /// O app abre a mesma página do site, marcada como app do iPhone: sem venda, sem preço e sem "instalar".
    static func tela(_ rota: String? = nil) -> URL {
        var c = URLComponents(url: base, resolvingAgainstBaseURL: false)!
        c.path = "/"
        c.queryItems = [URLQueryItem(name: "app", value: "ios")]
        if let rota { c.fragment = rota }
        return c.url!
    }
    static func eNosso(_ url: URL?) -> Bool {
        guard let u = url, let h = u.host, u.scheme == base.scheme, let b = base.host else { return false }
        return h == b && u.port == base.port
    }
    /// Domínio vinculado ao app (WKAppBoundDomains): liga o modo sem internet da página (service worker).
    /// Em teste, com outro servidor, fica desligado.
    static var vinculado: Bool { base.host == "meuliso.n8nimperio.tech" }
}

@main
final class Aplicativo: UIResponder, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    func application(_ application: UIApplication, didFinishLaunchingWithOptions opcoes: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        #if DEBUG
        // teste do diário sem internet: grava o dia de hoje como se ela tivesse tocado nas notas da tela sem internet
        if let t = ProcessInfo.processInfo.environment["MEULISO_DIA_OFFLINE"] {
            let n = t.split(separator: ",").compactMap { Int($0) }
            let f = DateFormatter(); f.locale = Locale(identifier: "en_US_POSIX"); f.dateFormat = "yyyy-MM-dd"
            if n.count == 3 { Guardado.guardaDia(DiaOffline(data: f.string(from: Date()), frizz: n[0], brilho: n[1], maciez: n[2])) }
        }
        #endif
        return true
    }
    // lembrete que chega com o app aberto também aparece no topo
    func userNotificationCenter(_ c: UNUserNotificationCenter, willPresent n: UNNotification) async -> UNNotificationPresentationOptions { [.banner, .list, .sound] }
    // tocar no lembrete abre a tela dele (ex.: /cuidados/H)
    func userNotificationCenter(_ c: UNUserNotificationCenter, didReceive r: UNNotificationResponse) async {
        let rota = r.notification.request.content.userInfo["rota"] as? String ?? ""
        await MainActor.run {
            if let n = Navegador.atual { n.abreTela(rota) } else { Navegador.telaAoAbrir = rota }
        }
    }
}

final class Cena: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    func scene(_ scene: UIScene, willConnectTo sessao: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let cena = scene as? UIWindowScene else { return }
        let w = UIWindow(windowScene: cena)
        w.rootViewController = Navegador()
        w.makeKeyAndVisible()
        window = w
    }
    // ao voltar para o app, se estava na tela sem internet, tenta de novo
    func sceneDidBecomeActive(_ scene: UIScene) { Navegador.atual?.voltouAoApp() }
}
