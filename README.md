# Manus in Motion

웹캠에 비친 손가락 움직임을 3D 손·전완 해부 모형이 따라 하는 웹페이지. 주동근과 지배 신경이 빛나고, 신경 손상 때의 손 모양도 볼 수 있다.

**열기: https://polk246802-ops.github.io/manus-in-motion/**

- 카메라 영상은 보는 사람의 기기 안에서만 처리하며 저장하거나 전송하지 않는다.
- 교육용이다. 진단, ROM 측정, 천자나 nerve block의 위치 판단에 쓸 수 없다.

## 라이선스

- `data/hand-rig.json`: Z-Anatomy, BodyParts3D © The Database Center for Life Science, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). 원본을 단순화하고, 나누고, 관절에 묶어 움직이게 고쳤다. 이 파일도 같은 조건을 따른다.
- `vendor/` 의 MediaPipe 파일: Google, Apache License 2.0 (`vendor/LICENSE-mediapipe.txt`), 수정하지 않음
- `vendor/three.min.js`, `vendor/OrbitControls.js`: three.js 0.147, MIT (`vendor/LICENSE-three.txt`)
