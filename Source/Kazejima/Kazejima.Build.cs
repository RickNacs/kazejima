using UnrealBuildTool;
public class Kazejima : ModuleRules
{
	public Kazejima(ReadOnlyTargetRules Target) : base(Target)
	{
		PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
		PublicIncludePaths.Add(ModuleDirectory);
		PublicDependencyModuleNames.AddRange(new string[] { "Core", "ApplicationCore", "CoreUObject", "Engine", "SlateCore", "Slate", "InputCore", "Json", "AudioMixer", "ImageCore", "HTTP" });
		PrivateDependencyModuleNames.AddRange(new string[] { "RenderCore", "RHI", "Renderer", "ImageWrapper", "MeshDescription", "StaticMeshDescription" });
	}
}
