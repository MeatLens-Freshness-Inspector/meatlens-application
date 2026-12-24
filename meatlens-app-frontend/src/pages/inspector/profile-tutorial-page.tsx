import {
  ProfileTutorialPageView,
  useProfileTutorialPage,
} from "@/features/tutorials";
import { renderRealTutorialScene } from "@/widgets/tutorial-scenes";

const ProfileTutorialPage = () => {
  const profileTutorialPage = useProfileTutorialPage();

  return (
    <ProfileTutorialPageView
      {...profileTutorialPage}
      renderScene={renderRealTutorialScene}
    />
  );
};

export default ProfileTutorialPage;
