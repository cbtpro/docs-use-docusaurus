import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LoginServiceTest {
    record User(String name) {}

    interface UserRepository {
        User findByName(String name);
    }

    static class LoginService {
        private final UserRepository repository;

        LoginService(UserRepository repository) {
            this.repository = repository;
        }

        User findUser(String name) {
            return repository.findByName(name);
        }
    }

    @Mock
    UserRepository repository;

    @InjectMocks
    LoginService service;

    @Test
    void returnsUserFromRepository() {
        var alice = new User("alice");
        when(repository.findByName("alice")).thenReturn(alice);

        var actual = service.findUser("alice");

        assertEquals(alice, actual);
        verify(repository).findByName("alice");
    }
}
