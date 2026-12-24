import {
  ProfileHelpPageView,
  useProfileHelpPage,
} from "@/features/tutorials";
import { renderRealTutorialScene } from "@/widgets/tutorial-scenes";

const ProfileHelpPage = () => {
  const profileHelpPage = useProfileHelpPage();

  return (
    <ProfileHelpPageView
      {...profileHelpPage}
      renderScene={renderRealTutorialScene}
    />
  );
};

export default ProfileHelpPage;
