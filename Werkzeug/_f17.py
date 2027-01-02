import sys,re; sys.path.insert(0,'D:/KazejimaUnreal/Werkzeug'); from er import er
Q='D:/KazejimaUnreal/Source/Kazejima/'
def lies(n): return open(Q+n,encoding='utf-8',newline='').read()
def schreib(n,t): open(Q+n,'w',encoding='utf-8',newline='').write(t)
t=lies('KzMenue.cpp'); nl='\r\n' if '\r\n' in t else '\n'; t=t.replace('\r\n','\n')
a=t.index('void SKzMenue::MalPause('); b=t.index('void SKzMenue::Malen(FKzMaler& M)')
neu=r'''/* Pause: links die Knöpfe, in der Mitte die Einstellungen, rechts die Karte, unten deine Werte */
void SKzMenue::MalPause(FKzMaler& M, double& Y)
{
	AKzWagen* W = Wagen.Get(); const bool bR = W->Rennen.IsValid(); FKzSchrift& S = W->Katalog.Schrift;
	Kopf(M, bR ? W->Rennen->T->Name : W->PauseTitel.IsEmpty() ? FString(TEXT("Pause")) : W->PauseTitel, TEXT("一時停止"), RD, Y, 34);
	const double Unten = FMath::Max3(MalLinks(M, KY), MalMitte(M, KY), MalKarte(M)); Y = Unten; if (bR) return;
	const FKzStand& Q = W->Stand; double Schnell = 0; for (const auto& P : Q.Radar) Schnell = FMath::Max(Schnell, P.Value); const FString Leer = TEXT("–");
	const TArray<TPair<FString, FString>> L = { { TEXT("Sterne"), FString::Printf(TEXT("%d / %d"), Q.Sterne.Num(), W->SterneAlle()) }, { TEXT("Versteckte Autos"), FString::Printf(TEXT("%d / 4"), Q.Fund.Num()) }, { TEXT("Aufträge"), Q.Auftraege ? FString::Printf(TEXT("%d (%d ♥)"), Q.Auftraege, Q.Herzen) : Leer }, { TEXT("Bester Drift"), Q.Drift > 0 ? FKzRennen::Zahl(Q.Drift) : Leer }, { TEXT("Bester Burnout"), Q.Burnout > 0 ? FKzRennen::Zahl(Q.Burnout) : Leer }, { TEXT("Weitester Sprung"), Q.Sprung > 0 ? FString::Printf(TEXT("%d m"), FMath::RoundToInt32(Q.Sprung)) : Leer }, { TEXT("Blitzerfoto"), Schnell > 0 ? FString::Printf(TEXT("%d km/h"), FMath::FloorToInt32(Schnell + .5)) : Leer } };
	Y += 22; const double B = Breit - 2 * RD, Fb = B / L.Num(); M.Farbe(K::Hx(TEXT("f1e7d2"))); M.Rund(RD, Y, B, 78, 12);
	for (int32 i = 0; i < L.Num(); i++) { const double X = RD + Fb * (i + .5); if (i) { M.Farbe(K::Hx(TEXT("dccfb2"))); M.Kasten(RD + Fb * i - 1, Y + 16, 2, 46); } M.Farbe(K::Hx(SCHWARZ)); K::Text(M, S, L[i].Value, X, Y + 29, 24); M.Farbe(K::Hx(TEXT("6f6350"))); K::Text(M, S, L[i].Key, X, Y + 57, 15); } Y += 78;
}
/* Ein Knopf der linken Spalte: Name links, die Taste dazu klein rechts */
void SKzMenue::Eintrag(FKzMaler& M, double Y, double H, const FString& N, const TCHAR* Taste, int32 So, TFunction<void()> Tun)
{
	FKzSchrift& S = Wagen->Katalog.Schrift; const bool b = Knopf(RD, Y, LB, H, N, MoveTemp(Tun));
	if (So == 0) K::Schild(M, RD, Y, LB, H, 12, b ? TEXT("ee3f24") : ROT); else if (So == 1) { M.Farbe(K::Hx(b ? TEXT("2b4488") : BLAU)); M.Rund(RD, Y, LB, H, 12); } else if (b) { M.Farbe(K::Hx(TEXT("eadfc6"))); M.Rund(RD, Y, LB, H, 12); }
	M.Farbe(K::Hx(So == 2 ? SCHWARZ : HELL)); if (So == 0) K::Text(M, S, N, RD + LB / 2, Y + H / 2 + 1, 23, 0); else K::Text(M, S, N, RD + 20, Y + H / 2 + 1, So == 1 ? 21 : 19, 2, -1);
	if (Taste) { M.Farbe(K::Hx(TEXT("3d539a"))); M.Rund(RD + LB - 46, Y + H / 2 - 15, 30, 30, 7); M.Farbe(K::Hx(HELL)); K::Text(M, S, Taste, RD + LB - 31, Y + H / 2 + 1, 17); }
}
double SKzMenue::MalLinks(FKzMaler& M, double Y)
{
	AKzWagen* W = Wagen.Get(); const bool bR = W->Rennen.IsValid(); auto E = [&](const TCHAR* N, const TCHAR* Ta, int32 So, TFunction<void()> Tun) { const double H = So == 0 ? 64 : So == 1 ? 54 : 42; Eintrag(M, Y, H, N, Ta, So, MoveTemp(Tun)); Y += H + (So == 2 ? 2 : 10); };
	E(TEXT("Weiterfahren"), nullptr, 0, [W] { W->PauseSetzen(false); });
	if (bR) { E(TEXT("Rennen neu starten"), nullptr, 1, [W] { W->RennenAuf(); }); E(TEXT("Strecke wählen"), nullptr, 1, [W] { W->StreckenwahlAuf(); }); } else { E(TEXT("Rennen fahren"), nullptr, 1, [W] { W->StreckenwahlAuf(); }); E(TEXT("Werkstatt"), TEXT("G"), 1, [W] { W->WerkstattAuf(); }); }
	E(TEXT("Fotomodus"), TEXT("B"), 1, [W] { W->FotoAuf(); }); E(TEXT("Auto zurücksetzen"), nullptr, 1, [W] { W->PauseSetzen(false); W->Zuruecksetzen(); });
	if (!bR && W->Auftrag.Laeuft()) E(TEXT("Auftrag abbrechen"), TEXT("X"), 1, [W] { W->PauseSetzen(false); W->Auftrag.Abbruch(); });
	Y += 6; M.Farbe(K::Hx(TEXT("dccfb2"))); M.Kasten(RD, Y, LB, 2); Y += 12; if (bR) E(TEXT("Freie Fahrt"), nullptr, 2, [W] { W->FreieFahrt(); });
	E(TEXT("Hauptmenü"), nullptr, 2, [W] { W->MenueAuf(); }); E(TEXT("Fehler & Kritik"), nullptr, 2, [W] { if (W->Dialog) W->Dialog->Auf(SKzDialog::Kritik); }); E(TEXT("Spiel beenden"), nullptr, 2, [W] { UKismetSystemLibrary::QuitGame(W, Cast<APlayerController>(W->GetController()), EQuitPreference::Quit, false); }); return Y - 2;
}
/* Regler: anklicken oder ziehen, in Schritten von 5 */
void SKzMenue::Regler(FKzMaler& M, double X, double Y, double B, const FString& N, int32 Wert, TFunction<void(int32)> Tun)
{
	FKzSchrift& S = Wagen->Katalog.Schrift; M.Farbe(K::Hx(SCHWARZ)); K::Text(M, S, N, X, Y + 11, 18, 2, -1); K::Text(M, S, Wert ? FString::Printf(TEXT("%d %%"), Wert) : FString(TEXT("Aus")), X + B, Y + 11, 18, 2, 1);
	const double X0 = X + 13, L = B - 26, My = Y + 41, Kx = X0 + L * Wert / 100; const bool b = Knopf(X, Y + 22, B, 38, N, [this, X0, L, Wert, Tun] { const int32 n = FMath::Clamp(FMath::RoundToInt32((Maus.X - X0) / L * 20) * 5, 0, 100); if (n != Wert) Tun(n - Wert); }) || Zieh == N;
	M.Farbe(K::Hx(TEXT("dccfb2"))); M.Rund(X, My - 6, B, 12, 6); if (Wert) { M.Farbe(K::Hx(ROT)); M.Rund(X, My - 6, Kx - X, 12, 6); } M.Farbe(K::Hx(SCHWARZ)); M.Rund(Kx - 13, My - 13, 26, 26, 13); M.Farbe(K::Hx(b ? GOLD : HELL)); M.Rund(Kx - 9, My - 9, 18, 18, 9);
}
double SKzMenue::MalMitte(FKzMaler& M, double Y)
{
	AKzWagen* W = Wagen.Get(); FKzSchrift& S = W->Katalog.Schrift; const double X = MX; auto Reihe = [&](const TCHAR* Na, const TArray<FString>& N, int32 Nr, const TCHAR* Vor, TFunction<void(int32)> Tun) { M.Farbe(K::Hx(SCHWARZ)); K::Text(M, S, Na, X, Y + 9, 18, 2, -1); Wahl(M, X, Y + 23, MB, N, Nr, Vor, MoveTemp(Tun)); Y += 84; };
	if (!W->Rennen) Reihe(TEXT("Karte"), { TEXT("Insel"), TEXT("Costa Brisa") }, W->Stand.bMiami ? 1 : 0, TEXT("Karte "), [W](int32 i) { if ((i == 1) != W->Stand.bMiami) W->KarteWechseln(false); });
	Reihe(TEXT("Tageszeit"), { TEXT("Tag"), TEXT("Abend"), TEXT("Nacht"), TEXT("Wechsel") }, W->Stand.Zeit, TEXT("Zeit "), [W](int32 i) { W->ZeitWaehlen(i); });
	Reihe(TEXT("Wetter"), { FKzWetter::NAMEN[0], FKzWetter::NAMEN[1], FKzWetter::NAMEN[2] }, W->Stand.Wetter, TEXT("Wetter "), [W](int32 i) { W->WetterWaehlen(i); });
	Reihe(TEXT("Grafik"), { TEXT("Auto"), TEXT("Niedrig"), TEXT("Mittel"), TEXT("Hoch") }, (W->GrafikNr() + 1) % 4, TEXT("Grafik "), [W](int32 i) { W->GrafikWaehlen((i + 3) % 4); });
	if (W->Rennen) { auto Schalter = [&](const TCHAR* Na, const TCHAR* Vor, bool FKzStand::* F) { M.Farbe(K::Hx(SCHWARZ)); K::Text(M, S, Na, X, Y + 26, 18, 2, -1); Wahl(M, X + MB - 130, Y, 130, { TEXT("An"), TEXT("Aus") }, W->Stand.*F ? 0 : 1, Vor, [this, W, F](int32 i) { W->Stand.*F = i == 0; W->Stand.Sichern(); bNeu = true; }); Y += 58; }; Schalter(TEXT("Geister-Auto"), TEXT("Geist "), &FKzStand::bGeist); Schalter(TEXT("Fahrhilfe im Rennen"), TEXT("Hilfe "), &FKzStand::bHilfe); }
	if (UKzTon* T = W->Ton) { Regler(M, X, Y, MB, TEXT("Geräusche"), T->LautG, [W](int32 d) { W->Lauter(d, 0); }); Y += 66; Regler(M, X, Y, MB, TEXT("Musik"), T->LautM, [W](int32 d) { W->Lauter(0, d); }); Y += 60; } return Y;
}
/* Rechts die Karte zum Anklicken. Kartenbild und Wege kommen in OnPaint darüber */
double SKzMenue::MalKarte(FKzMaler& M)
{
	AKzWagen* W = Wagen.Get(); FKzSchrift& S = W->Katalog.Schrift; const double X = KX, Y = KY; M.Farbe(K::Hx(SCHWARZ)); M.Rund(X - 3, Y - 3, KG + 6, KG + 6, 8); M.Farbe(K::Hx(TEXT("24729c"))); M.Kasten(X, Y, KG, KG); if (W->Rennen) return Y + KG;
	Knopf(X, Y, KG, KG, TEXT("Karte"), [this, W, X, Y] { const double h = W->Netz.Halb * 2; W->NaviSetzen(((Maus.X - X) / KG - .5) * h, ((Maus.Y - Y) / KG - .5) * h, FString()); });
	double Yy = Y + KG + 14; const FString In = W->NaviHinweis.IsEmpty() ? W->Navi.Info(W->Auto.X, W->Auto.Z) : W->NaviHinweis; M.Farbe(K::Hx(SCHWARZ)); K::Text(M, S, In, X + KG / 2, Yy + 10, FMath::Min(18., 18 * KG / FMath::Max(1., S.Breite(2, In) * 18))); Yy += 30;
	const bool bZ = W->Navi.bZiel; const double Gb = bZ ? (KG - 10) / 2 : KG; Gross(M, X, Yy, Gb, 48, TEXT("Große Karte"), 1, [W] { W->KarteAuf(); }); if (bZ) Gross(M, X + Gb + 10, Yy, Gb, 48, TEXT("Ziel löschen"), 2, [W] { W->Navi.Loeschen(); W->NaviHinweis.Reset(); }); return Yy + 48;
}
'''
t=t[:a]+neu+t[b:]
def e(x,y):
    global t; assert t.count(x)==1,(t.count(x),x[:80]); t=t.replace(x,y)
e('A == Pause ? 520 : 560; if (A == Pause && Wagen.IsValid()) { Breit = 520 + KG + 14; Wagen->NaviHinweis.Reset(); }','A == Pause ? KX + KG + RD : 560; Zieh.Reset(); if (A == Pause && Wagen.IsValid()) Wagen->NaviHinweis.Reset();')
e('E.X + 520 * S, Y0 = E.Y + 24 * S','E.X + KX * S, Y0 = E.Y + KY * S')
e('{ Maus = Punkt(Ge, E); const int32 D = Drueber(); if (D != Ueber) bNeu = true; Ueber = D; return FReply::Handled(); }','{ Maus = Punkt(Ge, E); if (!Zieh.IsEmpty()) { if (!E.IsMouseButtonDown(EKeys::LeftMouseButton)) { Zieh.Reset(); bNeu = true; } else if (const FKnopf* Q = Knoepfe.FindByPredicate([this](const FKnopf& F) { return F.Name == Zieh; })) { const TFunction<void()> F = Q->Tun; F(); } return FReply::Handled(); } const int32 D = Drueber(); if (D != Ueber) bNeu = true; Ueber = D; return FReply::Handled(); }\nFReply SKzMenue::OnMouseButtonUp(const FGeometry& Ge, const FPointerEvent& E) { if (Zieh.IsEmpty()) return FReply::Handled(); Zieh.Reset(); bNeu = true; return FReply::Handled().ReleaseMouseCapture(); }')
e('const FString& Na = Knoepfe[D].Name; if (Wagen->Ton && Na != TEXT("Karte") && !Na.StartsWith(TEXT("Ort ")))','const FString Na = Knoepfe[D].Name; if (Na == TEXT("Geräusche") || Na == TEXT("Musik")) { Zieh = Na; R.CaptureMouse(AsShared()); } else if (Wagen->Ton && Na != TEXT("Karte"))')
e('static constexpr double RD = 24; // Rand im Menü\n','')
schreib('KzMenue.cpp',t.replace('\n',nl))
er('Kazejima/KzMenue.h',('double MalKarte(FKzMaler& M); static constexpr double KG = 440;','double MalKarte(FKzMaler& M); double MalLinks(FKzMaler& M, double Y); double MalMitte(FKzMaler& M, double Y); void Eintrag(FKzMaler& M, double Y, double H, const FString& N, const TCHAR* Taste, int32 So, TFunction<void()> Tun); void Regler(FKzMaler& M, double X, double Y, double B, const FString& N, int32 Wert, TFunction<void(int32)> Tun); FString Zieh; // dieser Regler wird gerade gezogen\n\tstatic constexpr double RD = 28, LB = 270, MX = RD + LB + 28, MB = 400, KX = MX + MB + 28, KY = 88, KG = 410; // Maße der Pause: Rand, linke Spalte, Mitte, Karte\n\t'),
 ('	virtual FReply OnMouseMove(','	virtual FReply OnMouseButtonUp(const FGeometry& G, const FPointerEvent& E) override;\n	virtual FReply OnMouseMove('))
# Tastenliste ganz weg
t=lies('KzDialog.cpp'); a=t.index('void SKzDialog::MalTasten('); b=t.index('\nvoid ',a+10) if '\nvoid ' in t[a+10:] else None
ende=t.index('\n}',a)+2; t=t[:a]+t[ende:].lstrip('\r\n')
t=t.replace(' else if (Ist == Tasten) MalTasten(M);','').replace(' : Ist == Tasten ? TEXT("操作")',''); assert 'Tasten)' not in t; schreib('KzDialog.cpp',t)
er('Kazejima/KzStart.h',('Kritik, Tasten };','Kritik };'),(' void MalTasten(FKzMaler& M);',''))
