/* Population of the iPhone 12 assemblies. Schematic page numbers are
 * one-based. A missing page means the body is only a visual estimate
 * at the registered pads. No electrical information is inferred.
 * The separate Wi-Fi drawing never contributes a 3D component.
 * D53G / D53P share land patterns. Use BOMOPTION=PRO for the second
 * camera supply, telephoto and LiDAR chains (74, 113–117, 138–139).
 * The mutually exclusive DPMIC straps are specified on page 128. */
(function(root){
 'use strict';
 const cjs=typeof module!=='undefined'&&module.exports;
 const family=cjs?require('./board-twelve114.js'):root.NexoTwelve114;
 const core=cjs?require('./board-population113.js'):root.NexoPopulation113;
 const ports=cjs?require('./board-ports114.js'):root.NexoPorts114;
 const boards={
  tm:[
   ['balun',4,0,'','art','T7500_S'],
   ['capacitor',2,0,'carbon','art','C5 C6 C516 C555 C603 C910 C928 C931 C1056 C1121 C1122 C1127 C1133 C1140 C1163 C1168 C1177 C1178 C1225 C1265 C1283'],
   ['capacitor',2,0,'grey','art','C1 C8 C32 C58 C82 C83 C85 C111 C112 C128 C131 C142 C144 C158 C191 C192 C194 C206 C224 C233 C234 C251 C283 C329 C336 C368 C369 C370 C372 C384 C387 C391 C392 C405 C418 C421 C423 C430 C431 C438 C454 C458 C471 C477 C481 C484 C500 C502 C504 C507 C514 C515 C525 C528 C535 C539 C542 C545 C550 C556 C563 C564 C567 C575 C578-582 C584 C587 C590 C591 C592 C594 C599 C607 C610 C613 C614 C630 C642 C643 C644 C653 C654 C660 C666 C672 C678 C679 C695 C697 C707 C709 C710 C712 C721 C723 C724 C726 C728 C731 C733 C734 C735 C738 C739 C741 C743 C749 C752 C753 C768 C775 C794 C795 C797 C800 C805 C808 C810 C816 C820-824 C828 C829 C839 C841 C842 C847 C856 C860 C862 C864 C868 C871 C877 C880 C881 C883 C884 C888 C890 C893 C898 C903 C909 C913 C918 C919 C922 C923 C925 C926 C927 C929 C930 C939-944 C949 C950 C952 C954-958 C960 C961 C970 C972 C973 C976 C977 C983 C996 C997 C999 C1009 C1010 C1014 C1027 C1030 C1041 C1042 C1044 C1045 C1047 C1049 C1050 C1052-1055 C1058 C1063 C1067 C1071 C1073 C1075 C1082-1086 C1088 C1089 C1090 C1092-1097 C1099 C1100 C1102 C1104 C1105 C1108 C1109 C1112 C1113 C1114 C1116 C1119 C1131 C1138 C1141 C1152 C1161 C1165 C1166 C1170 C1174 C1175 C1180 C1183 C1188 C1191 C1192 C1193 C1195 C1198 C1199 C1201-1208 C1210-1213 C1215 C1216 C1217 C1219 C1221 C1222 C1224 C1226-1240 C1242 C1243 C1245-1250 C1252-1256 C1258-1264 C1266 C1268 C1270-1274 C1276-1281 C1284-1287'],
   ['capacitor',2,0,'ochre','art','C2 C3 C4 C13 C22 C23 C27 C29 C30 C33 C36 C38 C39 C40 C46 C47 C48 C52 C57 C62 C66-72 C81 C84 C87 C96 C102 C107 C108 C113 C118-121 C123 C124 C127 C129 C132 C134 C135 C137-141 C143 C145 C146 C147 C149 C155 C159 C161 C162 C163 C165-168 C171-174 C176 C177 C178 C183 C186-189 C197 C198 C200-205 C207 C208 C209 C211 C212 C215 C217 C218 C219 C221 C223 C226 C227 C228 C230 C231 C236 C237 C238 C240 C244 C245 C249 C250 C253 C254 C256 C258 C260-263 C266 C267 C272 C273 C274 C276 C278 C281 C282 C285 C286 C287 C289-293 C295-298 C300 C304 C305 C307 C311 C314 C315 C322-326 C328 C331 C347 C348 C350 C354-363 C365 C373 C382 C386 C389 C390 C394 C401 C403 C406 C407 C412 C420 C424 C436 C437 C441 C442 C445 C446 C448 C453 C455 C456 C457 C460 C461 C464 C466 C469 C470 C472 C473 C474 C480 C483 C485-491 C493 C499 C501 C505 C508 C509 C521 C523 C524 C526 C529 C532 C533 C536 C541 C543 C544 C546 C548 C551 C553 C554 C561 C562 C568 C571 C577 C583 C588 C593 C608 C609 C615 C617 C619 C620 C622 C624 C625 C626 C629 C634 C636 C638 C639 C640 C645 C646 C647 C651 C652 C655 C656 C657 C659 C662 C663 C664 C667 C668 C671 C673 C676 C681 C683 C684 C688 C693 C694 C696 C701 C704 C708 C714 C716 C719 C725 C727 C729 C730 C737 C740 C742 C745 C746 C748 C750 C754 C756 C758-762 C764 C766 C769 C772 C773 C774 C776 C778 C779 C780 C782 C784 C786 C788 C789 C791 C802 C804 C807 C811 C812 C819 C826 C827 C835 C848 C849 C858 C869 C885 C886 C887 C892 C894 C912 C914 C916 C935 C936 C938 C951 C965 C966 C967 C969 C981 C986 C989 C998 C1013 C1018 C1028 C1029 C1037 C1038 C1039 C1043 C1046 C1059 C1065 C1066 C1070 C1074 C1077 C1078 C1079 C1081 C1103 C1115 C1117 C1118 C1123 C1125 C1135 C1136 C1137 C1142 C1144 C1146 C1148 C1149 C1151 C1153 C1156 C1159 C1160 C1164 C1176 C1181 C1189 C1190 C1209 C1218 C1220 C1223 C1251 C1257 C1269 C1275'],
   ['capacitor',2,0,'sand','art','C7 C9-12 C14-21 C24 C25 C26 C28 C31 C41 C42 C43 C45 C49 C50 C51 C53-56 C59 C60 C61 C63 C64 C65 C73 C74 C75 C77-80 C86 C88-92 C94 C95 C97-101 C103-106 C109 C110 C114-117 C122 C125 C126 C130 C133 C136 C148 C150 C152 C153 C154 C156 C157 C160 C164 C169 C170 C175 C179-182 C184 C190 C193 C195 C196 C210 C213 C214 C220 C222 C225 C229 C232 C235 C241 C243 C246 C248 C252 C257 C259 C264 C265 C268-271 C275 C277 C279 C280 C284 C288 C294 C299 C301 C302 C303 C306 C310 C312 C313 C316 C317 C318 C321 C327 C330 C332-335 C337-346 C349 C351 C352 C353 C364 C366 C367 C371 C374-381 C383 C385 C393 C395 C396 C397 C399 C400 C402 C404 C408-411 C413-417 C419 C422 C425-429 C432-435 C439 C440 C443 C444 C447 C449-452 C459 C462 C463 C465 C467 C468 C475 C476 C478 C479 C482 C492 C494-498 C503 C506 C510 C511 C512 C517-520 C522 C527 C530 C531 C534 C537 C538 C540 C547 C549 C552 C557-560 C565 C566 C570 C572 C573 C574 C576 C585 C586 C589 C596 C597 C598 C600 C601 C602 C604 C605 C611 C612 C616 C618 C623 C627 C628 C631 C632 C633 C637 C641 C649 C650 C658 C661 C665 C670 C674 C675 C677 C680 C682 C685 C686 C687 C689-692 C698 C699 C700 C702 C703 C705 C706 C711 C713 C715 C717 C718 C720 C722 C732 C736 C744 C747 C751 C755 C757 C763 C765 C767 C770 C771 C777 C781 C783 C785 C787 C792 C796 C798 C799 C801 C803 C806 C813 C814 C815 C817 C818 C825 C830-834 C836 C837 C838 C844 C850 C852 C853 C857 C859 C866 C870 C872 C873 C876 C878 C882 C889 C891 C896 C897 C899-902 C908 C911 C917 C920 C921 C924 C933 C937 C945-948 C964 C968 C971 C974 C975 C979 C980 C982 C984 C985 C987 C988 C990 C991 C993 C995 C1000 C1003 C1004 C1006 C1007 C1008 C1011 C1012 C1015 C1016 C1017 C1019-1026 C1031 C1032 C1033 C1048 C1057 C1060 C1061 C1062 C1064 C1072 C1080 C1087 C1106 C1107 C1110 C1111 C1120 C1126 C1129 C1130 C1132 C1134 C1139 C1143 C1145 C1147 C1150 C1154 C1155 C1157 C1158 C1162 C1167 C1169 C1171 C1172 C1173 C1179 C1182 C1184 C1186 C1194 C1197 C1200 C1214 C1267 C1282'],
   ['capacitor',2,0,'silver','art','C35 C1076 C1185'],
   ['capacitor',2,0,'slate','art','C34 C76 C93 C151 C185 C199 C239 C242 C247 C255 C319 C320 C388 C513 C569 C595 C621 C635 C648 C669 C851 C865 C963 C978 C1001 C1002 C1005 C1051 C1069 C1187'],
   ['chip',2,0,'carbon','art','X12 X168 X209 X210'],
   ['chip',2,0,'sand','art','X129 X137 X141 X169 X179 X207'],
   ['chip-inductor',2,0,'grey','art','L18 L19 L35 L36'],
   ['chip-inductor',2,0,'sand','art','L60'],
   ['crystal',2,0,'','art','Y4'],
   ['crystal',4,0,'','art','Y1 Y2 Y3'],
   ['dual-coil',4,0,'','art','L54 L56 L57'],
   ['empty',2,0,'','art','C37 C44 C216 C398 C606 C790 C793 C809 C840 C843 C845 C846 C854 C855 C861 C863 C867 C874 C875 C879 C895 C905 C906 C915 C932 C934 C953 C962 C992 C994 C1068 C1091 C1098 C1101 C1196 C1241 C1244 C1289 C1290 FL30 R1 R34 R43 R94 R99 R100 R101 R167 R171 R220 R249 R290 R319 R325 R334 R340 R354 R357 R359-362 R443 X1-11 X13-128 X130-136 X138 X139 X140 X142-167 X170-178 X180-206 X208 X211 X212'],
   ['empty',376,0,'','art','U_BG1_E'],
   ['feedthrough',4,0,'','art','C308 C309 C904 C1034 C1035 C1036 C1040 C1124 C1128'],
   ['ferrite',2,0,'grey','art','FL1 FL4 FL6-9 FL13 FL14 FL22 FL24 FL26 FL27'],
   ['ferrite',2,0,'sand','art','FL2 FL31 FL33'],
   ['ferrite',2,0,'silver','art','FL3 FL5 FL10 FL11 FL12 FL15 FL16 FL17 FL20 FL23 FL25 FL28 FL29'],
   ['ferrite',2,0,'slate','art','FL32'],
   ['ic',4,0,'','art','EEPROM_E U30 U5940 U5960 U11040'],
   ['ic',6,0,'','art','FL_ISG_L_W FL_ISG_U_W U39 U2420 U2470 U5900 U5910 U7310 U7320 U7340 U9920 U9930'],
   ['ic',8,0,'','art','U7330 U9910'],
   ['ic',9,0,'','art','L1_LNA_E L5_LNA_E U42 U1700 U6300'],
   ['ic',10,0,'','art','U_SP1'],
   ['ic',12,0,'','art','U41 U9400 U4300_E U4400_E'],
   ['ic',14,0,'','art','U7500'],
   ['ic',16,0,'','art','DPLXR_U_W U4200 U4600 U7300 U8400 U9500 UBBPMK_E'],
   ['ic',20,0,'','art','DSM_LB_E'],
   ['ic',22,0,'','art','MIMO_L_E MIMO_U_E'],
   ['ic',25,0,'','art','U6500 U9600'],
   ['ic',30,0,'','art','CPLR_L_E CPLR_U_E'],
   ['ic',35,0,'','art','U34 U_5G_U_W'],
   ['ic',40,0,'','art','U_APTL_E U_APTU_E U_QET0_E U_QET1_E'],
   ['ic',49,0,'','art','U35 U9100 U_2G_U_W'],
   ['ic',56,0,'','art','U8000 U8100 U8300 U9300'],
   ['ic',61,0,'','art','DSM_HB_E'],
   ['ic',62,0,'','art','U40'],
   ['ic',71,0,'','art','U4000'],
   ['ic',72,0,'','art','U5300'],
   ['ic',79,0,'','art','PA_LMB_E'],
   ['ic',81,0,'','art','NFC_F NFC_P'],
   ['ic',84,0,'','art','PA_LB_E'],
   ['ic',96,0,'','art','U7000'],
   ['ic',104,0,'','art','DSMUHB_E PAUHBL_E'],
   ['ic',110,0,'','art','U2900'],
   ['ic',112,0,'','art','U4400'],
   ['ic',135,0,'','art','U_SMR_E'],
   ['ic',144,0,'','art','U7800'],
   ['ic',145,0,'','art','UBBPMU_E'],
   ['ic',160,0,'','art','U_ROSE_R'],
   ['ic',166,0,'','art','PA_HB_E'],
   ['ic',210,0,'','art','U_WLAN_W'],
   ['ic',360,0,'','art','U3300'],
   ['ic',388,0,'','art','U_TAN_E'],
   ['ic',486,0,'','art','U_SDR_E'],
   ['ic',548,0,'','art','U_BB_E'],
   ['ic',1458,0,'','art','U1000'],
   ['micro-btb',10,0,'','art','J9'],
   ['micro-btb',14,0,'','art','J10100'],
   ['micro-btb',16,0,'','art','J2'],
   ['micro-btb',18,0,'','art','J10900 J11100'],
   ['micro-btb',19,0,'','art','JUAT2'],
   ['micro-btb',22,0,'','art','J10700'],
   ['micro-btb',24,0,'','art','J10800'],
   ['micro-btb',30,0,'','art','J14 J15'],
   ['micro-btb',34,0,'','art','J4 J11000 JUAT'],
   ['micro-btb',40,0,'','art','J_SMYR_E'],
   ['micro-btb',44,0,'','art','J6'],
   ['micro-btb',56,0,'','art','J10'],
   ['mosfet',8,0,'','art','Q4400'],
   ['power-inductor',2,0,'','art','L2 L4-17 L20-34 L37-49 L53 L55 L58 L59'],
   ['resistor',2,0,'carbon','art','R2-33 R35-42 R44-54 R57 R59-71 R73-93 R95-98 R103-149 R151-159 R161-166 R169 R170 R172-182 R184-196 R198-201 R203-210 R212-219 R221-228 R230-240 R242-248 R250 R251 R253-276 R278 R279 R280 R282 R283 R285-289 R291 R293 R295 R296 R297 R299-304 R306 R309-315 R317 R318 R321 R324 R326-333 R335 R336 R338 R339 R341 R343 R344 R345 R347 R349 R350 R351 R353 R355 R358 R363-367 R369 R371-376 R378-389 R391 R393 R395-414 R416-423 R427 R429 R431-441 R444 R446-451'],
   ['resistor',2,0,'grey','art','R202 R229 R307 R316 R337 R342 R346 R348 R352 R356 R368 R370 R377 R390 R392 R453 R454 R456'],
   ['resistor',2,0,'ochre','art','R183 R241 R252 R292 R425 R430 R442 R445'],
   ['resistor',2,0,'sand','art','R72 R102 R160 R197 R277 R284 R294 R298 R305 R320 R322 R394 R415 R424 R426 R428 R452 R455'],
   ['resistor',2,0,'silver','art','R168 R281'],
   ['resistor',2,0,'slate','art','R55 R56 R58 R150 R211 R308 R323'],
   ['rf-filter',3,0,'','art','C907 L50 L51 L52'],
   ['rf-filter',6,0,'','art','DPLX1_E FL300_R FL301_R FL302_R FLBPF8_R FLHPF6_R'],
   ['rf-filter',13,0,'','art','DPLX7_E DPLX8_E DPLX9_E TPLX2_E TPLX3_E'],
   ['rf-filter',17,0,'','art','QPLX4_E'],
   ['sim-deck',31,0,'','art','U1'],
   ['test',9,0,'','art','C1288'],
   ['test',24,0,'','art','J_FEZ_E'],
   ['test',662,0,'','art','J1 J3'],
   ['tvs',2,0,'','art','DZ1-7'],
  ],
  t12:[
   ['empty',4,0,'','art','EEPROM_E'],
   ['micro-btb',40,60,'','jcst','J_SMYR_E'],
   ['option',2,74,'','schematic','R1260'],
   ['option',2,113,'','schematic','C5604 C5610 C5611 C5640 C5650 C5670 C5680 C5690-5693 C5695 C5697'],
   ['option',2,114,'','schematic','C5700 R5710 R5720'],
   ['option',2,115,'','schematic','R5850 R5851 R5860 R5861'],
   ['option',2,116,'','schematic','C5930 C5931 R5930'],
   ['option',2,117,'','schematic','C6400-6403 C6410 C6411 C6412 C6420-6423 C6428 C6429 C6430 C6435-6438 L6400'],
   ['option',2,128,'','schematic','R9130'],
   ['option',2,138,'','schematic','C10510-10513 C10530-10537 C10550 C10551 C10552 C10554 FL10510 R10550'],
   ['option',2,139,'','schematic','C10600 C10601 C10610 C10620 C10630 C10640 C10650 C10651 C10670 C10671 C10681 C10682 C10690-10695 FL10660 FL10680 FL10690 R10610'],
   ['option',4,116,'','schematic','U5930'],
   ['option',20,117,'','schematic','U6400'],
   ['option',26,139,'','schematic','J10600'],
   ['option',72,113,'','schematic','U5600'],
  ],
  tp:[
   ['empty',40,0,'','art','J_SMYR_E'],
   ['empty',135,0,'','art','U_SMR_E'],
   ['empty',388,0,'','art','U_TAN_E'],
   ['ferrite',2,138,'','jcst','FL10510'],
   ['ferrite',2,139,'','jcst','FL10660 FL10680 FL10690'],
   ['micro-btb',26,139,'','jcst','J10600'],
   ['option',2,128,'','schematic','R9131'],
   ['power-inductor',2,117,'','jcst','L6400'],
   ['resistor',2,116,'','jcst','R5930'],
  ],
  tx:[
   ['balun',4,173,'','jcst','T7500_S'],
   ['capacitor',2,10,'','jcst','C1102 C1103 C1112 C1113 C1122 C1123'],
   ['capacitor',2,18,'','jcst','C1905'],
   ['capacitor',2,25,'','jcst','C2700 C2701 C2710 C2711'],
   ['capacitor',2,102,'','jcst','C302_R C303_R C304_R C312_R C313_R C314_R C315_R R317_R R318_R R319_R'],
   ['capacitor',2,105,'','jcst','C2005_E C2010_E'],
   ['capacitor',2,106,'','jcst','C2202_E C2207_E'],
   ['capacitor',2,107,'','jcst','C3004_E'],
   ['capacitor',2,108,'','jcst','L3502_E'],
   ['capacitor',2,113,'','jcst','C7534_I'],
   ['capacitor',2,116,'','jcst','C308_W C309_W'],
   ['capacitor',2,117,'','jcst','C318_W C319_W'],
   ['capacitor',2,138,'','jcst','C509_E'],
   ['capacitor',2,140,'','jcst','C602_E C605_E'],
   ['capacitor',2,143,'','jcst','C901_E'],
   ['capacitor',2,144,'','jcst','C1101_E C1102_E C1103_E C1104_E C1105_E C1106_E C1107_E C1108_E C1109_E C1110_E C1111_E C1112_E C1113_E C1114_E C1115_E C1116_E C1117_E C1118_E C1119_E C1120_E C1121_E C1122_E C1123_E C1124_E C1125_E C1126_E C1127_E C1128_E C1129_E C1130_E C1131_E C1132_E C1133_E C1134_E C1143_E C1144_E C1145_E'],
   ['capacitor',2,145,'','jcst','C1201_E C1202_E C1203_E C1204_E C1205_E C1206_E C1207_E C1208_E C1209_E C1210_E C1211_E C1212_E C1213_E C1214_E C1215_E C1216_E C1217_E C1218_E C1219_E C1220_E C1221_E C1222_E C1223_E C1224_E C1225_E C1228_E C1229_E C1230_E C1231_E C1232_E C1233_E C1234_E C1235_E C1236_E C1237_E C1238_E C1239_E'],
   ['capacitor',2,149,'','jcst','C1803_E'],
   ['capacitor',2,150,'','jcst','C1903_E'],
   ['capacitor',2,151,'','jcst','C2108_E'],
   ['capacitor',2,152,'','jcst','C2306_E C2311_E C2312_E'],
   ['capacitor',2,154,'','jcst','C2608_E C2614_E L2602_E'],
   ['capacitor',2,155,'','jcst','C2706_E'],
   ['capacitor',2,158,'','jcst','C3104_E C3106_E R3101_E'],
   ['capacitor',2,172,'','jcst','C7534_S'],
   ['capacitor',2,175,'','jcst','C232_W'],
   ['capacitor',2,177,'','jcst','C417_W C418_W'],
   ['chip-inductor',2,102,'','jcst','C322_R C323_R C324_R C332_R C333_R C334_R'],
   ['chip-inductor',2,106,'','jcst','C2209_E'],
   ['chip-inductor',2,108,'','jcst','R3503_E'],
   ['chip-inductor',2,111,'','jcst','R4001_E'],
   ['chip-inductor',2,117,'','jcst','R313_W'],
   ['chip-inductor',2,154,'','jcst','R2607_E R2609_E'],
   ['chip-inductor',2,158,'','jcst','L3101_E'],
   ['chip-inductor',2,175,'','jcst','R201_W'],
   ['crystal',2,31,'','jcst','Y3600'],
   ['crystal',4,9,'','jcst','Y1000'],
   ['crystal',4,140,'','jcst','Y601_E'],
   ['crystal',4,172,'','jcst','Y7500_S'],
   ['dual-coil',4,28,'','jcst','L3301 L3302 L3311'],
   ['empty',2,0,'','art','C3651 C4007 C9400 C9490 C10912 C11820 C11823 C2001_E C2002_E C205_R C3003_E C314_W C316_W C333_W C3522_E C383_W C5801_E C5802_E C5803_E C5804_E C5805_E C5806_E C5807_E C5808_E C5809_E C5810_E C5811_E C5812_E C5813_E C5814_E C5815_E C5816_E C5817_E C5818_E C5819_E C5820_E C5821_E C5822_E C5823_E C5824_E C5825_E C5826_E C5827_E C5828_E C5830_E C5901_E C5902_E C5911_E C5921_E C601_E C7547_S C907_E C908_E FL5911_E FL5921_E FL5931_E R0712 R0713 R0720 R0721 R0722 R0723 R0901 R0902 R0904 R0905 R0912 R0913 R0914 R0915 R0916 R0917 R0918 R0919 R0920 R0921 R0922 R0923 R0925 R0926 R0927 R0928 R0929 R0930 R0931 R0932 R0933 R0934 R0935 R0936 R0937 R0938 R0939 R0940 R0941 R0945 R0946 R0949 R0950 R0951 R0952 R0953 R0954 R0955 R0966 R0967 R0968 R0969 R0970 R0971 R8301 R2208_E R3004_E R312_W R3201_E R3501_E R3522_E R5931_E R5932_E R601_E R910_E XR2006_E XR2107_E XR2304_E XR2502_E XR2608_E XR2705_E XR2805_E XR2905_E XR7510_I XW4413 XW7317 XW9920 XW9940 XW10620 XW10630 XW10640 XW10641 XW10650 XW10651 XW10652 XW11012 XW11102 XW11120 XW11123 XW11130 XW11131 XW11132 XW11153 XW11202 XW11203 XW11211 XW11213 XW11252 XW11260 XW11262 XW11300 XW11301 XW11302 XW11701 XW11703 XW11706 XW11707 XW11790 XW11800-11809 XW11814 XW11822 XW11850 XW11860 XW11880 XW11882 XW12100 XW310_W XW364_W XW4302_E XW4303_E XW912_E XW913_E XW914_E'],
   ['empty',40,0,'','art','J_SMYR_E'],
   ['empty',135,0,'','art','U_SMR_E'],
   ['empty',376,0,'','art','U_BG1_E'],
   ['empty',388,0,'','art','U_TAN_E'],
   ['excluded',2,7,'','schematic','R0700'],
   ['excluded',2,77,'','schematic','C10611 C10660 C10661'],
   ['excluded',2,102,'','schematic','C300_R C317_R'],
   ['excluded',2,107,'','schematic','C3001_E C3002_E C3005_E C3006_E C3007_E C3008_E C3009_E L3001_E'],
   ['excluded',2,108,'','schematic','C3502_E'],
   ['excluded',2,111,'','schematic','C4002_E C4003_E C4004_E C4005_E L4002_E'],
   ['excluded',2,116,'','schematic','C379_W C389_W'],
   ['excluded',2,143,'','schematic','C906_E'],
   ['excluded',2,155,'','schematic','C2701_E C2702_E C2721_E C2722_E'],
   ['excluded',2,162,'','schematic','C3901_E C3902_E C3903_E C3904_E L3902_E L3903_E'],
   ['excluded',2,163,'','schematic','R4140_E'],
   ['excluded',2,171,'','schematic','C7558_S'],
   ['excluded',2,175,'','schematic','R257_W'],
   ['feedthrough',4,17,'','jcst','C1804-1810 C1891 C1892 C1893'],
   ['feedthrough',4,19,'','jcst','C2032'],
   ['feedthrough',4,175,'','jcst','C254_W C256_W'],
   ['ferrite',2,18,'','jcst','FL1950'],
   ['ferrite',2,26,'','jcst','FL2923 FL2925'],
   ['ferrite',2,75,'','jcst','FL10200 FL10201'],
   ['ferrite',2,76,'','jcst','FL10500 FL10501'],
   ['ferrite',2,77,'','jcst','FL10651 FL10660 FL10680'],
   ['ferrite',2,78,'','jcst','FL10700'],
   ['ferrite',2,79,'','jcst','FL10800'],
   ['ferrite',2,81,'','jcst','FL11014 FL11015'],
   ['ferrite',2,83,'','jcst','FL11200 FL11230'],
   ['ferrite',2,86,'','jcst','FL11801 FL11881'],
   ['ferrite',2,113,'','jcst','FL7500_I'],
   ['ferrite',2,147,'','jcst','FL1401_E'],
   ['ferrite',2,164,'','jcst','FL4301_E'],
   ['ferrite',2,165,'','jcst','FL4401_E'],
   ['ferrite',2,172,'','jcst','FL7500_S'],
   ['ic',6,175,'','jcst','FL_ISG_L_W FL_ISG_U_W'],
   ['ic',8,56,'','jcst','U7330'],
   ['ic',9,159,'','jcst','L1_LNA_E'],
   ['ic',9,160,'','jcst','L5_LNA_E'],
   ['ic',20,153,'','jcst','DSM_LB_E'],
   ['ic',22,156,'','jcst','MIMO_L_E'],
   ['ic',22,157,'','jcst','MIMO_U_E'],
   ['ic',61,154,'','jcst','DSM_HB_E'],
   ['link',2,0,'','art','XR2207_E XW11004 XW11010 XW11013 XW11122 XW11724 XW11817 XW11820 XW11823 XW12000'],
   ['micro-btb',10,73,'','jcst','J10000'],
   ['micro-btb',14,74,'','jcst','J10100'],
   ['micro-btb',16,90,'','jcst','J_SIM_E'],
   ['micro-btb',18,80,'','jcst','J10900'],
   ['micro-btb',19,88,'','jcst','JUAT2'],
   ['micro-btb',20,82,'','jcst','J11100'],
   ['micro-btb',22,78,'','jcst','J10700'],
   ['micro-btb',24,79,'','jcst','J10800'],
   ['micro-btb',24,89,'','jcst','JLAT'],
   ['micro-btb',26,77,'','jcst','J10600'],
   ['micro-btb',30,75,'','jcst','J10200'],
   ['micro-btb',32,81,'','jcst','J11000'],
   ['micro-btb',34,87,'','jcst','JUAT1'],
   ['micro-btb',52,76,'','jcst','J10500'],
   ['micro-btb',56,83,'','jcst','J11200'],
   ['micro-btb',58,86,'','jcst','J11800'],
   ['mosfet',8,38,'','jcst','Q4400'],
   ['power-inductor',2,52,'','jcst','L6400'],
   ['resistor',2,18,'','jcst','R1960 R1961'],
   ['resistor',2,22,'','jcst','R2426 R2473'],
   ['resistor',2,38,'','jcst','R4451'],
   ['resistor',2,42,'','jcst','R4900 R4910 R4920'],
   ['resistor',2,50,'','jcst','R5930'],
   ['resistor',2,66,'','jcst','R9122'],
   ['resistor',2,81,'','jcst','R11020 R11023'],
   ['resistor',2,102,'','jcst','R307_R R308_R R309_R'],
   ['resistor',2,105,'','jcst','R2007_E'],
   ['resistor',2,106,'','jcst','R2209_E'],
   ['resistor',2,107,'','jcst','R3002_E R3003_E R3005_E'],
   ['resistor',2,108,'','jcst','R3502_E'],
   ['resistor',2,109,'','jcst','R3601_E R3602_E R3603_E'],
   ['resistor',2,110,'','jcst','R3801_E R3802_E R3803_E'],
   ['resistor',2,111,'','jcst','R4002_E'],
   ['resistor',2,124,'','jcst','R0944'],
   ['resistor',2,125,'','jcst','R5030 R5040'],
   ['resistor',2,140,'','jcst','R607_E'],
   ['resistor',2,143,'','jcst','R901_E R902_E R903_E'],
   ['resistor',2,151,'','jcst','R2111_E'],
   ['resistor',2,152,'','jcst','R2305_E'],
   ['resistor',2,154,'','jcst','R2606_E'],
   ['resistor',2,155,'','jcst','R2708_E'],
   ['resistor',2,167,'','jcst','R5610_E'],
   ['resistor',2,175,'','jcst','R202_W R235_W R259_W'],
   ['rf-filter',3,74,'','jcst','FL10140-10143'],
   ['rf-filter',6,102,'','jcst','FL300_R FL301_R FL302_R FLBPF8_R FLHPF6_R'],
   ['rf-filter',6,107,'','jcst','DPLX1_E'],
   ['rf-filter',9,116,'','jcst','BPF_U_W'],
   ['rf-filter',9,117,'','jcst','BPF_L_W'],
   ['rf-filter',13,108,'','jcst','TPLX3_E'],
   ['rf-filter',13,109,'','jcst','DPLX7_E'],
   ['rf-filter',13,110,'','jcst','DPLX9_E'],
   ['rf-filter',13,158,'','jcst','TPLX2_E'],
   ['rf-filter',17,162,'','jcst','QPLX4_E'],
   ['rf-filter',28,111,'','jcst','QPLX8_E'],
   ['tvs',2,73,'','jcst','DZ10003 DZ10004'],
   ['tvs',2,81,'','jcst','DZ11010 DZ11012-11015'],
   ['tvs',2,167,'','jcst','DZ5600_E'],
  ],
  shared:[
   ['balun',4,171,'','jcst','T7500_S'],
   ['capacitor',2,0,'','art','C210 C218'],
   ['capacitor',2,40,'','jcst','C2114_E'],
   ['capacitor',2,42,'','jcst','C2608_E'],
   ['capacitor',2,46,'','jcst','C3008_E'],
   ['capacitor',2,47,'','jcst','L3101_E R3101_E'],
   ['capacitor',2,50,'','jcst','L3502_E'],
   ['capacitor',2,51,'','jcst','C3704_E'],
   ['capacitor',2,59,'','jcst','C5801_E C5802_E C5803_E C5823_E C5827_E C5828_E'],
   ['capacitor',2,63,'','jcst','C232_W C247_W'],
   ['capacitor',2,64,'','jcst','C318_W C319_W'],
   ['capacitor',2,73,'','jcst','C1102 C1103 C1112 C1113 C1122 C1123'],
   ['capacitor',2,81,'','jcst','C1905'],
   ['capacitor',2,88,'','jcst','C2700 C2701 C2710 C2711'],
   ['capacitor',2,116,'','jcst','C5902 C5903'],
   ['capacitor',2,168,'','jcst','C302_R C303_R C304_R C312_R C313_R C314_R R317_R R318_R R319_R'],
   ['capacitor',2,170,'','jcst','C7534_S'],
   ['capacitor',2,172,'','jcst','C7534_I'],
   ['capacitor',2,175,'','jcst','C2207_E'],
   ['capacitor',2,178,'','jcst','L3901_E'],
   ['capacitor',2,180,'','jcst','C308_W C309_W'],
   ['capacitor',2,182,'','jcst','C417_W C418_W'],
   ['chip',2,0,'','art','XCC1'],
   ['chip-inductor',2,42,'','jcst','R2607_E R2609_E'],
   ['chip-inductor',2,168,'','jcst','C322_R C323_R C324_R C332_R C333_R C334_R'],
   ['chip-inductor',2,174,'','jcst','R2007_E'],
   ['crystal',4,28,'','jcst','Y601_E'],
   ['crystal',4,72,'','jcst','Y1000'],
   ['crystal',4,94,'','jcst','Y3602'],
   ['crystal',4,170,'','jcst','Y7500_S'],
   ['dual-coil',4,91,'','jcst','L3301 L3302 L3311'],
   ['empty',2,0,'','art','C3653 C3671 C6342 C10100 C10110 C10120 C10130 C10540 C10702 C10823 C1112_E C1123_E C1145_E C1237_E C1401_E C2110_E C2120_E C2904_E C3010_E C3109_E C315_W C4133_E C5911_E C5914_E C723_E C7548_S C907_E C908_E R0712 R0720 R0721 R0722 R0723 R1403 R3651 R4413 R4414 R10402 R10703 R10914 R11107 R11281 R12509 R1402_E R1403_E R2106_E R463_W R5635_E R601_E R7510_I R910_E R912_E R913_E R914_E XR4412 XR7317 XR9920 XR10620 XR10630 XR10640 XR10650 XR10651 XR10670 XR10691 XR10692 XR10821 XR11004 XR11010 XR11012 XR11013 XR11037 XR11038 XR11039 XR11100-11106 XR11110 XR11130 XR11202 XR11203 XR11211 XR11250 XR11252 XR11253 XR11260 XR11262 XR11263 XR11500 XR11507 XR11509 XR11511 XR11512 XR11550 XR11580 XR11606 XR11607 XR11609 XR11610 XR11696 XR11697 XR12000 XR12100 XR12200 XR12201 XR12202 XR12711 XR12712 XR12714 XR2006_E XR2107_E XR2207_E XR2304_E XR2502_E XR2608_E XR2705_E XR2805_E XR2905_E XR310_W XR4302_E XR4303_E XW11213 XW11560 XW11570 XW11582 XW11690 Y3600'],
   ['empty',4,0,'','art','L11500 L11510 L11520 L11540'],
   ['empty',376,0,'','art','U_BG1_E'],
   ['excluded',2,43,'','schematic','C2701_E C2702_E C2708_E C2709_E'],
   ['excluded',2,46,'','schematic','C3005_E C3006_E C3007_E C3009_E L3001_E'],
   ['excluded',2,63,'','schematic','R257_W'],
   ['excluded',2,71,'','schematic','R0700'],
   ['excluded',2,169,'','schematic','C7512_S C7541_S C7558_S'],
   ['excluded',2,175,'','schematic','C2203_E C2204_E C2205_E C2206_E C2209_E C2210_E'],
   ['excluded',2,178,'','schematic','C3901_E C3902_E C3903_E C3904_E C3934_E L3902_E L3903_E L3904_E L3933_E'],
   ['feedthrough',4,63,'','jcst','C254_W C256_W'],
   ['feedthrough',4,80,'','jcst','C1804 C1806 C1809 C1810 C1891 C1892'],
   ['feedthrough',4,82,'','jcst','C2032'],
   ['ferrite',2,12,'','jcst','FL12205'],
   ['ferrite',2,35,'','jcst','FL1401_E'],
   ['ferrite',2,54,'','jcst','FL4301_E'],
   ['ferrite',2,55,'','jcst','FL4401_E'],
   ['ferrite',2,60,'','jcst','FL5911_E FL5921_E FL5931_E'],
   ['ferrite',2,81,'','jcst','FL1950'],
   ['ferrite',2,89,'','jcst','FL2923 FL2925'],
   ['ferrite',2,137,'','jcst','FL10410 FL10420'],
   ['ferrite',2,138,'','jcst','FL10500 FL10501'],
   ['ferrite',2,140,'','jcst','FL10700'],
   ['ferrite',2,141,'','jcst','FL10830'],
   ['ferrite',2,143,'','jcst','FL11014 FL11015'],
   ['ferrite',2,145,'','jcst','FL11230'],
   ['ferrite',2,146,'','jcst','FL11501 FL11502'],
   ['ferrite',2,170,'','jcst','FL7500_S'],
   ['ferrite',2,172,'','jcst','FL7500_I'],
   ['ic',6,63,'','jcst','FL_ISG_L_W FL_ISG_U_W'],
   ['ic',8,10,'','jcst','U7330'],
   ['ic',8,147,'','jcst','U11620'],
   ['ic',9,48,'','jcst','L1_LNA_E'],
   ['ic',9,49,'','jcst','L5_LNA_E'],
   ['ic',16,180,'','jcst','DPLXR_U_W'],
   ['ic',20,41,'','jcst','DSM_LB_E'],
   ['ic',22,44,'','jcst','MIMO_L_E'],
   ['ic',22,45,'','jcst','MIMO_U_E'],
   ['ic',61,42,'','jcst','DSM_HB_E'],
   ['link',2,0,'','art','XR9122 XR364_W XW9'],
   ['micro-btb',10,135,'','jcst','J10000'],
   ['micro-btb',14,136,'','jcst','J10100'],
   ['micro-btb',16,53,'','jcst','J_SIM_E'],
   ['micro-btb',18,142,'','jcst','J10900'],
   ['micro-btb',18,144,'','jcst','J11100'],
   ['micro-btb',19,149,'','jcst','JUAT2'],
   ['micro-btb',22,140,'','jcst','J10700'],
   ['micro-btb',24,141,'','jcst','J10800'],
   ['micro-btb',24,147,'','jcst','J11600'],
   ['micro-btb',32,143,'','jcst','J11000'],
   ['micro-btb',34,12,'','jcst','JLAT'],
   ['micro-btb',34,137,'','jcst','J10400'],
   ['micro-btb',34,148,'','jcst','JUAT1'],
   ['micro-btb',40,146,'','jcst','J11500'],
   ['micro-btb',48,145,'','jcst','J11200'],
   ['micro-btb',52,138,'','jcst','J10500'],
   ['mosfet',8,102,'','jcst','Q4400'],
   ['resistor',2,0,'','art','R431'],
   ['resistor',2,7,'','jcst','R5030 R5040'],
   ['resistor',2,28,'','jcst','R607_E'],
   ['resistor',2,31,'','jcst','R901_E R902_E R903_E'],
   ['resistor',2,40,'','jcst','R2109_E R2110_E'],
   ['resistor',2,42,'','jcst','R2606_E'],
   ['resistor',2,46,'','jcst','R3002_E R3003_E R3004_E R3005_E'],
   ['resistor',2,47,'','jcst','R3104_E R3106_E'],
   ['resistor',2,50,'','jcst','R3501_E R3503_E R3522_E'],
   ['resistor',2,51,'','jcst','R3702_E'],
   ['resistor',2,52,'','jcst','R3801_E R3803_E'],
   ['resistor',2,58,'','jcst','R5610_E R5611_E'],
   ['resistor',2,63,'','jcst','R201_W R259_W'],
   ['resistor',2,64,'','jcst','R313_W'],
   ['resistor',2,81,'','jcst','R1960 R1961'],
   ['resistor',2,102,'','jcst','R4451'],
   ['resistor',2,107,'','jcst','R4900 R4910 R4920'],
   ['resistor',2,116,'','jcst','R5960'],
   ['resistor',2,145,'','jcst','R11275 R11276'],
   ['resistor',2,168,'','jcst','R307_R R308_R R309_R'],
   ['resistor',2,174,'','jcst','R2004_E R2008_E'],
   ['resistor',2,175,'','jcst','R2208_E R2209_E'],
   ['resistor',2,176,'','jcst','R2306_E R2307_E'],
   ['resistor',2,177,'','jcst','R3601_E R3602_E R3603_E'],
   ['resistor',2,178,'','jcst','R3901_E R3902_E R3904_E'],
   ['rf-filter',3,136,'','jcst','FL10100 FL10110 FL10120 FL10130'],
   ['rf-filter',6,46,'','jcst','DPLX1_E'],
   ['rf-filter',6,168,'','jcst','FL300_R FL301_R FL302_R FLBPF8_R FLHPF6_R'],
   ['rf-filter',9,64,'','jcst','BPF_L_W'],
   ['rf-filter',13,47,'','jcst','TPLX2_E'],
   ['rf-filter',13,50,'','jcst','TPLX3_E'],
   ['rf-filter',13,51,'','jcst','DPLX8_E'],
   ['rf-filter',13,52,'','jcst','DPLX9_E'],
   ['rf-filter',13,177,'','jcst','DPLX7_E'],
   ['rf-filter',17,178,'','jcst','QPLX4_E'],
   ['tvs',2,135,'','jcst','DZ10003 DZ10004'],
   ['tvs',2,143,'','jcst','DZ11010 DZ11012-11015'],
  ],
 };
 const types={feedthrough:'capacitor','dual-coil':'inductor','chip-inductor':'inductor',
   'power-inductor':'inductor','rf-filter':'filter',ferrite:'filter',balun:'filter',tvs:'diode',
   rectifier:'diode',mosfet:'transistor','micro-btb':'fpc','sim-deck':'sim',chip:'passive'};
 const colors={white:'#d5d6d8',blue:'#3a65ba',carbon:'#20232b',slate:'#283746',
   silver:'#9dabb3',grey:'#848689',sand:'#ab936d',ochre:'#c2a569'};
 const methods={art:'registered-artwork',schematic:'schematic',jcst:'jcst+schematic'};
 let cached;
 function scoped(data){
  const rev=family?.profile(data);
  if(!rev)return;
  if(cached?.key===rev.key)return cached.lookup;
  const {key,id,doc,image}=rev,rows=new Map();
  const sections=key==='tp'||key==='t12'?[boards.shared,boards[key]]:[boards[key]];
  for(const list of sections)for(const [style,count,pg,tone,mode,names] of list){
   function add(ref){
    if(rows.has(ref))throw Error('Referência repetida na linha 12');
    const row={key,ref,style,count,kind:types[style]||style,source:pg?doc:image,
     page:pg||null,method:methods[mode]};
    if(style==='empty'||style==='excluded'||style==='option'){
     row.population='not-fitted';
     row.reason=style==='option'?(pg===128?'BOARD_ID':'BOMOPTION=PRO'):pg?'NOSTUFF':'bare pads';
    }
    if(style==='test'||style==='link')row.bare=true;
    if(tone)row.coating=colors[tone];
    rows.set(ref,row);
   }
   for(const token of names.split(' ')){
    const range=/^([A-Z_]+)(\d+)-(\d+)$/.exec(token);
    if(range)for(let i=+range[2];i<=+range[3];i++)add(range[1]+i);
    else add(token);
   }
  }
  const lookup=(board,ref)=>board===id?rows.get(ref):undefined;
  cached={key,lookup};
  return lookup;
 }
 function resolves(row,e){
  // D54, page 102 excludes C300_R and C317_R. The C315_R exclusion
  // applies to D53 only. Page 124 makes R0944 conditional on Kolkata.
  // The pictured board has the NO-KOLKATA link. Never lift an actual
  // DNP marker in the map, schematic records or BOM.
  return row?.key==='tx'&&({C315_R:102,R0944:124})[row.ref]===row.page&&
   e?.page===row.page&&e?.source===row.source&&e?.population==='ambiguous'&&
   e.reason?.startsWith('Unresolved NOSTUFF marker in local aligned specification corridor;');
 }
 function fit(row,pins,bounds,u,net,c){
  const {ref,key,style,count,coating}=row;
  if(!bounds||u<1900||u>2100||row.bare||row.population==='not-fitted'||
     pins.length!==count||pins.some(p=>!p.bbox||p.hole&&style!=='sim-deck'))return;
  const positions=new Map(pins.map(p=>[String(p.name),p]));
  if(positions.size!==count)return;
  const pin=n=>positions.get(String(n)),signal=n=>net(pin(n)||{}),
   d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)/u;
  if(style==='micro-btb')return ports.fit(row,pins,bounds,u);
  if(style==='sim-deck'){
   if(key!=='tm'||ref!=='U1'||count!==31||pins.some(p=>(+p.name<=16)!==!!p.hole)||
     [1,2,3,4,7,8].map(signal).join('|')!=='GND|BB_SIM1_CLK_CONN|BB_SIM1_DETECT_CONN|BB_SIM1_RESET_CONN|BB_SIM1_DATA_CONN|PP_UIM1_LDO11'||
     Math.abs(bounds.size[0]/u-18.44)>.17||Math.abs(bounds.size[1]/u-16.33)>.17)return;
   return {heightMm:2.30,simFamily:'m12',coversChips:true,package:'nano-SIM'};
  }
  // NC 1/3, grounded 2/5, and two RF terminals on the UWB filters.
  // The mini gives the 8 GHz output a different net prefix.
  if(style==='rf-filter'&&count===6&&/^FL(?:30[012]|BPF8|HPF6)_R$/.test(ref)){
   if(![1,2,3,4,5,6].every(pin)||signal(1)||signal(3)||signal(2)!=='GND'||signal(5)!=='GND')return;
   const antenna={FL300_R:0,FL301_R:1,FL302_R:3}[ref];
   const names=antenna!==undefined?['50_R1_ANT'+antenna+'_FIL_IN','50_R1_ANT'+antenna+'_FIL_OUT']:
    ref==='FLHPF6_R'?['50_UWB_ANT2_6G_FL_OUT','50_UWB_ANT2_6G_FL_IN']:
    [key==='tm'?'50_TRX_R1_ANT2_8G_FL_OUT':'50_UWB_ANT2_8G_FL_OUT','50_UWB_ANT2_8G_FL_IN'];
   if(signal(4)!==names[0]||signal(6)!==names[1]||Math.abs(Math.max(...bounds.size)/u-1.04)>.16)return;
   return {size:bounds.size.map(v=>v*.949),heightMm:.46,coating:ref==='FLHPF6_R'?'#c9bdaa':'#978962'};
  }
  if(style==='power-inductor'&&ref==='L6400'&&(key==='tp'||key==='tx')){
   if(count!==2||signal(1)!=='LX_WILL_VSN'||signal(2)!=='LX_WILL_VSP')return;
   const [l,w]=bounds.size.map(v=>v/u),pro=key==='tp';
   if(Math.abs(l-(pro?2.045:2.784))>.08||Math.abs(w-(pro?1.60:1.28))>.08)return;
   return {size:[2*u,(pro?1.60:1.20)*u],heightMm:pro?.65:.8,package:pro?'2016':'2012'};
  }
  if(style==='dual-coil'){
   if(![1,2,3,4].every(signal)||!/^LX_/.test(signal(1))||!/^LX_/.test(signal(2))||
      Math.abs(d(pin(1),pin(3))-1.82)>.16)return;
   return {size:bounds.size.map(v=>v*.948),heightMm:.88};
  }
  if(style==='feedthrough'){
   // The Pro Max reverses 2/3 on the CPU decoupling parts, but not on
   // the pair of RF bypasses. Derive the long axis from the actual ends.
   const end=key==='tx'&&!ref.endsWith('_W')?2:3,side=end===2?3:2;
   if(![1,2,3,4].every(signal)||signal(side)!=='GND'||signal(4)!=='GND'||
     signal(1)==='GND'||signal(end)==='GND')return;
   const a=pin(1),b=pin(end),q=pin(side),z=pin(4),long=d(a,b),short=d(q,z);
   if(Math.abs(long-.96)>.105||Math.abs(short-.45)>.091||
     Math.abs((a.x-b.x)*(q.x-z.x)+(a.y-b.y)*(q.y-z.y))>.055*u*u)return;
   return {angleRad:Math.atan2(b.y-a.y,b.x-a.x),size:[Math.max(1,long*1.065)*u,.5*u],
    heightMm:.45,package:'0402',endPads:['1',String(end)]};
  }
  if(style==='ic'&&key==='tm'&&(ref==='U1000'||ref==='U2900')){
   const [l,w]=bounds.size.map(v=>v/u);
   if(l<14||l>15.15||w<10.9||w>13.5||pins.filter(p=>net(p)).length<72)return;
   return {heightMm:ref==='U1000'?.89:.85,terminalStyle:ref==='U1000'?'balls':'lands',terminalEvidence:'geometry'};
  }
  if(count===2&&style!=='power-inductor'&&style!=='crystal'){
   // Includes physically present links with GND on both pads. Keep
   // those nets untouched. No guessed value for unlabelled chip bodies.
   if(!(pin(1)&&pin(2)||style==='tvs'&&pin('A')&&pin('K'))||
      pins.some(p=>!net(p))&&!(key==='tm'&&ref==='C1284'))return;
   const pitch=d(...pins);
   if(pitch<.254||pitch>1.56)return;
   const [l,w,code]=pitch<.364?[.4,.2,'01005']:pitch<.59?[.6,.30,'0201']:
    pitch<.882?[1,.5,'0402']:[1.6,.8,'0603'];
   const size=[l,w].map((v,i)=>Math.min(v*u,bounds.size[i]*.963));
   const low=style==='resistor'||style==='tvs'||style==='chip';
   return {size,coating,package:code,heightMm:Math.min(low?.34:.73,size[1]/u*(low?.68:.931))};
  }
  return core.fit(row,pins,bounds,u,net,c);
 }
 const api=Object.freeze({scoped,fit,resolves});
 if(cjs)module.exports=api;
 root.NexoTwelveParts114=api;
})(globalThis);
