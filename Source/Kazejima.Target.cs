using UnrealBuildTool;
public class KazejimaTarget : TargetRules
{
	public KazejimaTarget(TargetInfo Target) : base(Target)
	{
		Type = TargetType.Game;
		DefaultBuildSettings = BuildSettingsVersion.V8;
		IncludeOrderVersion = EngineIncludeOrderVersion.Unreal5_9;
		ExtraModuleNames.Add("Kazejima");
	}
}
