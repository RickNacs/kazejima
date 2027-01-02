import sys; sys.path.insert(0,'D:/KazejimaUnreal/Werkzeug'); from er import er
er('KazejimaEditor/KzEinbau.cpp',
('const float B = FMath::Abs(E[3] - E[0]); if (B > 5) {','const float B = FMath::Abs(E[3] - E[0]); if (U[q * 8] < .01f && U[q * 8 + 2] > .99f) { // ein ganzer Kreis: der verschwindet, wenn man die Laterne umfährt\n'),
('if (Art < 4) M->BlendMode = BLEND_Additive;','if (Art < 4) M->BlendMode = BLEND_Additive; if (Art != 1) M->bUseTranslucencyVertexFog = false;'),
)
