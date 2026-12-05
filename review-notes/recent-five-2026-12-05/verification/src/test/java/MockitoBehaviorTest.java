import org.junit.jupiter.api.*;
import org.mockito.InOrder;
import java.util.List;
import static org.mockito.Mockito.*;
import static org.junit.jupiter.api.Assertions.*;
class MockitoBehaviorTest {
 interface Directory { LoginServiceTest.User find(String name); boolean active(); List<String> names(); }
 @Test @DisplayName("未设置行为：对象为空，boolean 为 false，List 为空集合")
 void defaultsDependOnReturnType(){var d=mock(Directory.class);assertNull(d.find("missing"));assertFalse(d.active());assertEquals(List.of(),d.names());}
 @Test @DisplayName("verify 检查调用，InOrder 才明确检查顺序")
 void orderIsExplicit(){var d=mock(Directory.class);d.active();d.names();verify(d).names();verify(d).active();InOrder o=inOrder(d);o.verify(d).active();o.verify(d).names();}
 @Test @DisplayName("doReturn 设置 spy 行为时不调用真实方法")
 void avoidsRealCallDuringStubbing(){List<String> list=spy(new java.util.ArrayList<String>());doReturn("replacement").when(list).get(0);assertEquals("replacement",list.get(0));assertTrue(list.isEmpty());}
}
